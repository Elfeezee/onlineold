'use server';

/**
 * @fileOverview This file implements the AI-powered document suggestion flow for KASUPDA.
 *
 * It takes a user's search query and past access patterns as input and suggests
 * potentially relevant documents.
 *
 * @ExportedFunction suggestRelevantDocuments -  Suggests relevant documents based on search query and user access patterns.
 * @ExportedType SuggestRelevantDocumentsInput - Input type for suggestRelevantDocuments function.
 * @ExportedType SuggestRelevantDocumentsOutput - Output type for suggestRelevantDocuments function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestRelevantDocumentsInputSchema = z.object({
  searchQuery: z.string().describe('The user\u2019s current search query.'),
  pastAccessPatterns: z
    .string()
    .describe(
      'A comma-separated string of document names the user has accessed in the past.'
    ),
});
export type SuggestRelevantDocumentsInput = z.infer<
  typeof SuggestRelevantDocumentsInputSchema
>;

const SuggestRelevantDocumentsOutputSchema = z.object({
  suggestedDocuments: z
    .array(z.string())
    .describe('An array of potentially relevant document names.'),
});
export type SuggestRelevantDocumentsOutput = z.infer<
  typeof SuggestRelevantDocumentsOutputSchema
>;

export async function suggestRelevantDocuments(
  input: SuggestRelevantDocumentsInput
): Promise<SuggestRelevantDocumentsOutput> {
  return suggestRelevantDocumentsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestRelevantDocumentsPrompt',
  input: {schema: SuggestRelevantDocumentsInputSchema},
  output: {schema: SuggestRelevantDocumentsOutputSchema},
  prompt: `You are an AI assistant that suggests relevant documents to KASUPDA staff based on their search queries and past access patterns.

  Given the user's search query: {{{searchQuery}}}
  And their past access patterns: {{{pastAccessPatterns}}}

  Suggest a list of potentially relevant document names that the user might be interested in. Only return the names of the documents.
  Do not include any additional information, just the names of the documents.
  If there are no relevant documents, return an empty array.
  `,
});

const suggestRelevantDocumentsFlow = ai.defineFlow(
  {
    name: 'suggestRelevantDocumentsFlow',
    inputSchema: SuggestRelevantDocumentsInputSchema,
    outputSchema: SuggestRelevantDocumentsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
