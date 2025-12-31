import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Dump, DumpCategory, MoodEmoji, FilterType, ContentFormat, WritingStyle, RewriteLevel } from "../types/dump";
import { getOpenAIChatResponse } from "../api/chat-service";
import { useSettingsStore } from "./settingsStore";

interface DumpState {
  dumps: Dump[];
  hasSeenOnboarding: boolean;
  addDump: (dump: Omit<Dump, "id" | "createdAt">) => Promise<string>;
  updateDump: (id: string, updates: Partial<Dump>) => void;
  deleteDump: (id: string) => void;
  deleteDumps: (ids: string[]) => void;
  clearAllDumps: () => void;
  updateDumpsFolder: (ids: string[], folderId: string | undefined) => void;
  getDumpById: (id: string) => Dump | undefined;
  searchDumps: (query: string) => Dump[];
  filterDumps: (filter: FilterType) => Dump[];
  categorizeDump: (text: string) => Promise<DumpCategory>;
  formatAndStructureText: (text: string) => Promise<string>;
  generateHeading: (text: string) => Promise<string>;
  generateAIClarity: (dumpId: string) => Promise<void>;
  transformToContent: (text: string, format: ContentFormat) => Promise<string>;
  rewriteInStyle: (text: string, style: WritingStyle, level: RewriteLevel) => Promise<string>;
  completeOnboarding: () => void;
  logout: () => void;
}

export const useDumpStore = create<DumpState>()(
  persist(
    (set, get) => ({
      dumps: [],
      hasSeenOnboarding: false,

      addDump: async (dump) => {
        const id = `dump_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const createdAt = Date.now();

        // Store raw transcript before formatting
        const rawTranscript = dump.text;

        // Format and structure the text using AI
        let formattedText = dump.text;
        try {
          formattedText = await get().formatAndStructureText(dump.text);
        } catch (error) {
          console.error("Failed to format text:", error);
        }

        // Generate heading from the text
        let heading: string | undefined;
        try {
          heading = await get().generateHeading(formattedText);
        } catch (error) {
          console.error("Failed to generate heading:", error);
        }

        // Auto-categorize the dump using AI
        let category: DumpCategory | undefined;
        try {
          category = await get().categorizeDump(formattedText);
        } catch (error) {
          console.error("Failed to categorize dump:", error);
        }

        const newDump: Dump = {
          id,
          createdAt,
          category,
          heading,
          rawTranscript,
          ...dump,
          text: formattedText,
        };

        set((state) => ({
          dumps: [newDump, ...state.dumps],
        }));

        return id;
      },

      updateDump: (id, updates) => {
        set((state) => ({
          dumps: state.dumps.map((dump) =>
            dump.id === id ? { ...dump, ...updates } : dump
          ),
        }));
      },

      deleteDump: (id) => {
        set((state) => ({
          dumps: state.dumps.filter((dump) => dump.id !== id),
        }));
      },

      deleteDumps: (ids) => {
        set((state) => ({
          dumps: state.dumps.filter((dump) => !ids.includes(dump.id)),
        }));
      },

      clearAllDumps: () => {
        set({ dumps: [] });
      },

      updateDumpsFolder: (ids, folderId) => {
        set((state) => ({
          dumps: state.dumps.map((dump) =>
            ids.includes(dump.id) ? { ...dump, folderId } : dump
          ),
        }));
      },

      getDumpById: (id) => {
        return get().dumps.find((dump) => dump.id === id);
      },

      searchDumps: (query) => {
        const lowerQuery = query.toLowerCase();
        return get().dumps.filter(
          (dump) =>
            dump.text.toLowerCase().includes(lowerQuery) ||
            dump.category?.toLowerCase().includes(lowerQuery) ||
            dump.mood?.includes(lowerQuery)
        );
      },

      filterDumps: (filter) => {
        if (filter === "All") return get().dumps;

        return get().dumps.filter((dump) => {
          switch (filter) {
            case "Work":
              return dump.category === "Task" || dump.category === "Reminder";
            case "Personal":
              return dump.category === "Random";
            case "Emotional":
              return dump.category === "Emotion";
            case "Ideas":
              return dump.category === "Idea";
            default:
              return true;
          }
        });
      },

      categorizeDump: async (text) => {
        try {
          const prompt = `Categorize the following thought into exactly one category: Idea, Task, Emotion, Reminder, or Random. Only respond with the category name, nothing else.

Thought: "${text}"

Category:`;

          const response = await getOpenAIChatResponse(prompt);
          const category = response.content.trim() as DumpCategory;

          // Validate the response
          const validCategories: DumpCategory[] = ["Idea", "Task", "Emotion", "Reminder", "Random"];
          if (validCategories.includes(category)) {
            return category;
          }

          return "Random";
        } catch (error) {
          console.error("Categorization error:", error);
          return "Random";
        }
      },

      formatAndStructureText: async (text) => {
        try {
          // Get user settings
          const settings = useSettingsStore.getState();
          const { writingStyle, rewriteLevel, inputLanguage, outputLanguage } = settings;

          // Build style description
          const styleDescriptions = {
            casual: "friendly, conversational, and relaxed",
            professional: "polished, business-like, and formal",
            creative: "expressive, imaginative, and artistic",
            concise: "brief, direct, and to-the-point",
            detailed: "comprehensive, thorough, and explanatory",
          };

          const levelDescriptions = {
            minimal: "Make only light touch-ups: fix obvious typos and basic grammar. Preserve the original structure and wording as much as possible.",
            moderate: "Balance clarity and originality: fix grammar, improve sentence flow, and organize thoughts, but keep the authentic voice.",
            extensive: "Fully restructure and polish: rewrite for maximum clarity, proper paragraphing, smooth transitions, and professional presentation.",
          };

          const languageNames = {
            en: "English",
            es: "Spanish",
            fr: "French",
            de: "German",
            it: "Italian",
            pt: "Portuguese",
            zh: "Chinese",
            ja: "Japanese",
            ko: "Korean",
            ar: "Arabic",
            hi: "Hindi",
            ru: "Russian",
          };

          const prompt = `You are a professional text editor. Transform the raw brain dump text into clear, well-formatted text.

Input Language: ${languageNames[inputLanguage]}
Output Language: ${languageNames[outputLanguage]}
Writing Style: ${styleDescriptions[writingStyle]}
Editing Level: ${levelDescriptions[rewriteLevel]}

IMPORTANT FORMATTING RULES:
1. ${levelDescriptions[rewriteLevel]}
2. ${inputLanguage !== outputLanguage ? `Translate from ${languageNames[inputLanguage]} to ${languageNames[outputLanguage]}` : "Keep the same language"}
3. Apply ${styleDescriptions[writingStyle]} style throughout
4. Keep the original meaning and emotion intact
5. Do not add new information or change the core message
6. ALWAYS structure the text into clear paragraphs - separate distinct ideas or topics with blank lines
7. Each paragraph should focus on one main idea or thought
8. Use proper paragraph breaks to make the text easy to read and scan
9. If the content has multiple points or ideas, ensure each gets its own paragraph
10. Return ONLY the formatted text, no extra commentary
11. Do NOT use markdown formatting (no #, ##, **, etc.)
12. Do NOT use emojis

Raw text: "${text}"

Formatted text (with proper paragraphs):`;

          const response = await getOpenAIChatResponse(prompt);
          return response.content.trim();
        } catch (error) {
          console.error("Text formatting error:", error);
          return text; // Return original text if formatting fails
        }
      },

      generateHeading: async (text) => {
        try {
          // Get output language from settings
          const settings = useSettingsStore.getState();
          const { outputLanguage } = settings;

          const languageNames = {
            en: "English",
            es: "Spanish",
            fr: "French",
            de: "German",
            it: "Italian",
            pt: "Portuguese",
            zh: "Chinese",
            ja: "Japanese",
            ko: "Korean",
            ar: "Arabic",
            hi: "Hindi",
            ru: "Russian",
          };

          const prompt = `Generate a short, concise heading (3-7 words) in ${languageNames[outputLanguage]} that captures the main idea of this text. The heading should be clear and descriptive. Return ONLY the heading, nothing else.

Text: "${text}"

Heading:`;

          const response = await getOpenAIChatResponse(prompt);
          return response.content.trim();
        } catch (error) {
          console.error("Heading generation error:", error);
          // Generate a fallback heading from first few words
          const words = text.split(" ").slice(0, 5).join(" ");
          return words.length > 50 ? words.substring(0, 47) + "..." : words;
        }
      },

      generateAIClarity: async (dumpId) => {
        const dump = get().getDumpById(dumpId);
        if (!dump) return;

        try {
          // Get output language from settings
          const settings = useSettingsStore.getState();
          const { outputLanguage } = settings;

          const languageNames = {
            en: "English",
            es: "Spanish",
            fr: "French",
            de: "German",
            it: "Italian",
            pt: "Portuguese",
            zh: "Chinese",
            ja: "Japanese",
            ko: "Korean",
            ar: "Arabic",
            hi: "Hindi",
            ru: "Russian",
          };

          const prompt = `You are a gentle, supportive AI assistant helping someone process their thoughts. Analyze this thought and provide your response in ${languageNames[outputLanguage]}:

1. A brief, compassionate summary (1-2 sentences)
2. A gentle, actionable suggestion (1 sentence)

Thought: "${dump.text}"

Format your response as:
Summary: [your summary]
Suggestion: [your suggestion]`;

          const response = await getOpenAIChatResponse(prompt);
          const content = response.content;

          // Parse the response
          const summaryMatch = content.match(/Summary:\s*(.+?)(?=\nSuggestion:|$)/s);
          const suggestionMatch = content.match(/Suggestion:\s*(.+?)$/s);

          const aiSummary = summaryMatch ? summaryMatch[1].trim() : content.split("\n")[0];
          const aiSuggestion = suggestionMatch ? suggestionMatch[1].trim() : "Take a moment to reflect on this thought.";

          get().updateDump(dumpId, { aiSummary, aiSuggestion });
        } catch (error) {
          console.error("AI clarity generation error:", error);
          get().updateDump(dumpId, {
            aiSummary: "Unable to generate summary at this time.",
            aiSuggestion: "Try again later or reflect on this thought yourself.",
          });
        }
      },

      transformToContent: async (text, format) => {
        try {
          const settings = useSettingsStore.getState();
          const { outputLanguage } = settings;

          const languageNames = {
            en: "English",
            es: "Spanish",
            fr: "French",
            de: "German",
            it: "Italian",
            pt: "Portuguese",
            zh: "Chinese",
            ja: "Japanese",
            ko: "Korean",
            ar: "Arabic",
            hi: "Hindi",
            ru: "Russian",
          };

          const formatPrompts: Record<ContentFormat, string> = {
            podcast: `Transform this into an engaging podcast script. Include:
- A compelling intro hook
- Natural conversational flow with transitions
- Key talking points expanded with examples
- Questions to engage listeners
- A memorable outro with call-to-action
Format as a complete podcast episode script.`,

            blog: `Transform this into a well-structured blog post. Include:
- An attention-grabbing title
- Engaging introduction with a hook
- Clear section headings and subheadings
- Well-developed paragraphs with examples
- Conclusion with key takeaways
- SEO-friendly formatting`,

            newsletter: `Transform this into an email newsletter. Include:
- A compelling subject line
- Personal, conversational greeting
- Clear sections with subheadings
- Actionable insights or tips
- Engaging closing with next steps
- Call-to-action`,

            twitter: `Transform this into a Twitter/X thread. Create:
- A strong hook tweet (first tweet)
- 5-8 connected tweets expanding on key points
- Each tweet should be under 280 characters
- Use engaging language and line breaks
- End with a summary tweet and CTA
Number each tweet (1/X format)`,

            linkedin: `Transform this into a LinkedIn post. Include:
- A strong opening line that hooks professionals
- Personal story or insight
- Professional value and learnings
- Industry-relevant perspective
- Engaging question for comments
- 3-5 relevant hashtags
Keep it professional but personable.`,

            instagram: `Transform this into Instagram caption content. Include:
- Attention-grabbing first line
- Story-driven middle section with line breaks
- Emotional connection and relatability
- Call-to-action or question
- 15-20 relevant hashtags grouped at the end
- Emojis where appropriate
Keep paragraphs short for mobile readability.`,

            facebook: `Transform this into a Facebook post. Include:
- Conversational, friendly opening
- Story or anecdote that resonates
- Key message with emotional appeal
- Call-to-action or discussion prompt
- Keep it authentic and community-focused`,

            youtube: `Transform this into a YouTube video script. Include:
- Hook (first 10 seconds)
- Introduction of topic
- Main content broken into clear segments
- Timestamps for sections
- Engagement prompts (like, subscribe, comment)
- Outro with call-to-action
Format with [SECTION] markers.`,

            article: `Transform this into a professional article. Include:
- Compelling headline
- Strong lead paragraph
- Well-researched body with supporting points
- Data or examples where applicable
- Expert tone and authority
- Conclusion tying everything together
- Suggested further reading`,

            "press-release": `Transform this into a press release. Include:
- [FOR IMMEDIATE RELEASE] header
- Compelling headline in title case
- Strong lead paragraph (who, what, when, where, why)
- Quote from key person
- Supporting details and background
- Boilerplate company information
- Media contact information
Follow AP style formatting.`,

            list: `Transform this into a clean, organized list. Include:
- Extract all actionable items, ideas, and key points
- Use clear bullet points or numbered items
- Group related items under subheadings if applicable
- Prioritize items by importance or logical order
- Keep each item concise and actionable
- Add checkboxes ([ ]) for task items if appropriate
Make it scannable and easy to reference.`,

            post: `Transform this into a general social media post. Include:
- Strong opening hook that grabs attention
- Core message delivered concisely
- Authentic, conversational tone
- Emotional resonance or value for the reader
- Call-to-action or thought-provoking ending
- 3-5 relevant hashtags
Keep it platform-agnostic and shareable.`,

            advert: `Transform this into sales copy that actually sells. Write like the greats - David Ogilvy, Gary Halbert, Eugene Schwartz. Include:
- A headline that stops people mid-scroll and makes them curious
- An opening line that hits their problem or want right away
- Body copy that shows them what life looks like after they buy
- Real proof - quotes, results, numbers that back up the claims
- A reason to act now, not later
- A simple, clear ask that feels like the obvious next step
- Words that stir feelings - fear of missing out, desire, relief
- Mix short punchy lines with longer ones that build the case
- Answer their doubts before they even think them
- Finish with a P.S. that reminds them of the main win
Write like you are talking to one person. Make them feel something. Every word should push toward the sale.`,
          };

          const prompt = `You are an expert content creator. Transform the following brain dump into ${format} content in ${languageNames[outputLanguage]}.

IMPORTANT FORMATTING RULES:
- Do NOT use any markdown formatting (no #, ##, ###, **, *, ---, etc.)
- Do NOT use emojis
- Use plain text only with clear line breaks for structure
- For headings, simply use ALL CAPS or write them on their own line
- For lists, use simple dashes (-) or numbers (1. 2. 3.)
- Keep the output clean and readable as plain text

${formatPrompts[format]}

Original content: "${text}"

Generate the ${format} content now (remember: no markdown, no emojis, plain text only):`;

          const response = await getOpenAIChatResponse(prompt);
          return response.content.trim();
        } catch (error) {
          console.error("Content transformation error:", error);
          throw new Error("Failed to transform content. Please try again.");
        }
      },

      rewriteInStyle: async (text, style, level) => {
        try {
          const settings = useSettingsStore.getState();
          const { outputLanguage } = settings;

          const languageNames: Record<string, string> = {
            en: "English",
            es: "Spanish",
            fr: "French",
            de: "German",
            it: "Italian",
            pt: "Portuguese",
            zh: "Chinese",
            ja: "Japanese",
            ko: "Korean",
            ar: "Arabic",
            hi: "Hindi",
            ru: "Russian",
          };

          const styleDescriptions: Record<WritingStyle, string> = {
            casual: "friendly, relaxed, like talking to a friend",
            professional: "polished, formal, business-like",
            creative: "expressive, artistic, with flair",
            concise: "short, direct, no fluff",
            detailed: "thorough, with full explanations",
          };

          const levelDescriptions: Record<RewriteLevel, string> = {
            minimal: "Light touch - fix typos and grammar only, keep original wording",
            moderate: "Balanced - improve flow and clarity, keep the voice",
            extensive: "Full rewrite - restructure completely for best presentation",
          };

          const prompt = `Rewrite this text in a ${style} style (${styleDescriptions[style]}).

Editing level: ${level} - ${levelDescriptions[level]}

Language: ${languageNames[outputLanguage]}

Rules:
- Keep the same meaning and key points
- Apply the ${style} tone and word choice
- Follow the ${level} editing level guidelines
- ALWAYS structure the text into clear paragraphs with blank lines between them
- Each paragraph should focus on one main idea
- Make sure the text is well-organized and easy to read
- Do NOT use markdown (no #, ##, **, etc.)
- Do NOT use emojis
- Just return the rewritten text, nothing else

Text to rewrite:
"${text}"

Rewritten text (with proper paragraphs):`;

          const response = await getOpenAIChatResponse(prompt);
          return response.content.trim();
        } catch (error) {
          console.error("Style rewrite error:", error);
          throw new Error("Failed to rewrite. Please try again.");
        }
      },

      completeOnboarding: () => {
        set({ hasSeenOnboarding: true });
      },

      logout: () => {
        set({ hasSeenOnboarding: false });
      },
    }),
    {
      name: "braindump-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
