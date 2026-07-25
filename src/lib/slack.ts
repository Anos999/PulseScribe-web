import type { SlackBlock, SlackPayload } from '@/types';

const MAX_SECTION_CHARS = 2900;

/**
 * Converts a Markdown executive summary into a rich Slack Block Kit payload.
 *
 * Parsing strategy:
 *  • H1 `# …`   → header block (plain_text, 150 char limit)
 *  • H2 `## …`  → section block with bold *text* + preceding divider
 *  • H3 `### …` → section block with italic _text_
 *  • `- …` lines under an "Action Items" heading → checkboxes (mrkdwn list)
 *  • All other paragraphs → section blocks
 *  • `---` lines → divider blocks
 *
 * Slack Block Kit limits:
 *  • Max 50 blocks per message
 *  • Section text: max 3000 chars
 *  • Header text: max 150 chars
 */
export function buildSlackPayload(markdown: string): SlackPayload {
  const blocks: SlackBlock[] = [];

  // ── Top-level header block ───────────────────────────────────────────────
  blocks.push({
    type: 'header',
    text: {
      type: 'plain_text',
      text: '📋 PulseScribe — Meeting Summary',
      emoji: true,
    },
  });

  const lines = markdown.split('\n');
  let i = 0;
  let inActionItems = false;
  const actionItemLines: string[] = [];

  const flushActionItems = () => {
    if (actionItemLines.length === 0) return;
    const mrkdwn = actionItemLines
      .map((line) => {
        const text = line.replace(/^[-*]\s*/, '').trim();
        return `☐ ${text}`;
      })
      .join('\n');

    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: truncate(mrkdwn, MAX_SECTION_CHARS) },
    });
    actionItemLines.length = 0;
    inActionItems = false;
  };

  while (i < lines.length && blocks.length < 48) {
    const raw = lines[i];
    const line = raw.trim();
    i += 1;

    if (line === '') continue;

    // ── Horizontal rule ──────────────────────────────────────────────────
    if (line === '---' || line.match(/^─{3,}$/)) {
      flushActionItems();
      blocks.push({ type: 'divider' });
      continue;
    }

    // ── H1 → header block ────────────────────────────────────────────────
    if (line.startsWith('# ')) {
      flushActionItems();
      const text = line.slice(2).trim().slice(0, 148);
      // Skip if this is a duplicate of our injected header
      if (!text.toLowerCase().includes('executive summary')) {
        blocks.push({
          type: 'header',
          text: { type: 'plain_text', text, emoji: true },
        });
      }
      continue;
    }

    // ── H2 → divider + bold section ──────────────────────────────────────
    if (line.startsWith('## ')) {
      flushActionItems();
      const heading = line.slice(3).trim();
      inActionItems =
        heading.toLowerCase().includes('action') ||
        heading.toLowerCase().includes('task');
      blocks.push({ type: 'divider' });
      blocks.push({
        type: 'section',
        text: { type: 'mrkdwn', text: `*${escapeSlack(heading)}*` },
      });
      continue;
    }

    // ── H3 → italic section ──────────────────────────────────────────────
    if (line.startsWith('### ')) {
      flushActionItems();
      const heading = line.slice(4).trim();
      blocks.push({
        type: 'section',
        text: { type: 'mrkdwn', text: `_${escapeSlack(heading)}_` },
      });
      continue;
    }

    // ── List items ────────────────────────────────────────────────────────
    if (line.match(/^[-*]\s+/)) {
      if (inActionItems) {
        actionItemLines.push(line);
      } else {
        // Collect consecutive list items into one section block
        const items: string[] = [line];
        while (i < lines.length && lines[i].trim().match(/^[-*]\s+/)) {
          items.push(lines[i].trim());
          i += 1;
        }
        const mrkdwn = items
          .map((l) => `• ${escapeSlack(l.replace(/^[-*]\s*/, '').trim())}`)
          .join('\n');
        blocks.push({
          type: 'section',
          text: { type: 'mrkdwn', text: truncate(mrkdwn, MAX_SECTION_CHARS) },
        });
      }
      continue;
    }

    // ── Regular paragraph ─────────────────────────────────────────────────
    if (!inActionItems) {
      flushActionItems();
      const text = convertInlineMarkdown(line);
      blocks.push({
        type: 'section',
        text: { type: 'mrkdwn', text: truncate(text, MAX_SECTION_CHARS) },
      });
    }
  }

  flushActionItems();

  // ── Footer context block ─────────────────────────────────────────────────
  blocks.push({ type: 'divider' });
  blocks.push({
    type: 'context',
    elements: [
      {
        type: 'mrkdwn',
        text: `Sent via *PulseScribe* · ${new Date().toLocaleString('en-US', {
          dateStyle: 'medium',
          timeStyle: 'short',
        })} · <https://pulsescribe.app|pulsescribe.app>`,
      },
    ],
  });

  return { blocks: blocks.slice(0, 50) };
}

function escapeSlack(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function convertInlineMarkdown(text: string): string {
  return escapeSlack(text)
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/`(.+?)`/g, '`$1`')
    .replace(/__(.+?)__/g, '_$1_');
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + '…';
}
