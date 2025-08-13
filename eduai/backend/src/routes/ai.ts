import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, getCurrentUser, AuthRequest } from '../middleware/auth';
import { ENV } from '../config/env';
import { AiMessage } from '../models/AiMessage';
import { searchYoutubeSuggestions } from '../utils/youtube';
import axios from 'axios';

const router = Router();
const limiter = rateLimit({ windowMs: 60_000, max: 10 });

router.post('/query', requireAuth(), limiter, async (req: AuthRequest, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const question = (req.body?.question || '').toString().trim();
    const courseText = (req.body?.courseText || '').toString().trim();
    if (!question && !courseText) return res.status(400).json({ error: 'Question or courseText required' });

    const hasActive = user.subscriptionStatus === 'active';
    if (!hasActive) {
      if (user.freeTrialRemaining <= 0) {
        return res.status(402).json({ error: 'Subscription required' });
      }
      user.freeTrialRemaining -= 1;
      await user.save();
    }

    const prompt = buildPrompt(question, courseText);

    const { data: completion } = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: ENV.OPENAI_MODEL,
        messages: [
          { role: 'system', content: 'Tu es un assistant pédagogique. Réponds de façon claire, structurée et concise.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3
      },
      { headers: { Authorization: `Bearer ${ENV.OPENAI_API_KEY}` } }
    );

    const answer = completion.choices?.[0]?.message?.content?.trim() || 'Aucune réponse.';

    const yt = await searchYoutubeSuggestions(question || courseText);
    const suggestions = yt.map((y) => ({ type: 'youtube' as const, title: y.title, url: y.url }));

    const record = await AiMessage.create({ userId: user._id, question: question || courseText, answer, suggestions });

    return res.json({ answer, suggestions, freeTrialRemaining: user.freeTrialRemaining, messageId: record._id });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    return res.status(500).json({ error: 'AI processing failed' });
  }
});

router.get('/history', requireAuth(), async (req: AuthRequest, res) => {
  const user = await getCurrentUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  const items = await AiMessage.find({ userId: user._id }).sort({ createdAt: -1 }).limit(50);
  return res.json({ items });
});

function buildPrompt(question: string, courseText: string) {
  let prompt = '';
  if (courseText) {
    prompt += `Résumé et points clés du cours suivant:\n\n${courseText}\n\n`;
  }
  if (question) {
    prompt += `Question de l'étudiant: ${question}\n`;
  }
  prompt += `\nFourni également: \n- une explication pas à pas, \n- des conseils d'étude, \n- 3 mots-clés importants.`;
  return prompt;
}

export default router;