
Aqui estão todos os componentes necessários para recriar o agente de análise de previsão em um novo projeto Genkit/Next.js.

======================================================================
1. DEPENDÊNCIAS (package.json)
======================================================================
Certifique-se de que seu `package.json` inclua as seguintes dependências:

"dependencies": {
  ...
  "@genkit-ai/googleai": "^1.14.1",
  "genkit": "^1.14.1",
  "zod": "^3.24.2",
  ...
}


======================================================================
2. FLUXO GENKIT (coloque em `src/ai/flows/forecast-analysis.ts`)
======================================================================

'use server';

/**
 * @fileOverview An AI agent that provides analysis of forecast data.
 *
 * - forecastAnalysis - A function that provides insights on trends, anomalies, and recommendations.
 * - ForecastAnalysisInput - The input type for the forecastAnalysis function.
 * - ForecastAnalysisOutput - The return type for the forecastAnalysis function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ForecastAnalysisInputSchema = z.object({
  forecastData: z.string().describe('JSON string containing the forecast data to be analyzed. This includes aggregated chart data and key performance metrics.'),
});
export type ForecastAnalysisInput = z.infer<typeof ForecastAnalysisInputSchema>;

const ForecastAnalysisOutputSchema = z.object({
  analysis: z.array(
    z.object({
      area: z.string().describe('The specific area of the analysis (e.g., Accuracy, Trend, Bias, Specific Product Family).'),
      observation: z.string().describe('A key observation or finding from the data in that area.'),
      recommendation: z.string().describe('A suggested action or recommendation based on the observation.'),
    })
  ).describe('A list of insights and analyses based on the provided forecast data.'),
});
export type ForecastAnalysisOutput = z.infer<typeof ForecastAnalysisOutputSchema>;

export async function forecastAnalysis(input: ForecastAnalysisInput): Promise<ForecastAnalysisOutput> {
  return forecastAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'forecastAnalysisPrompt',
  input: {schema: ForecastAnalysisInputSchema},
  output: {schema: ForecastAnalysisOutputSchema},
  prompt: `Você é um analista de S&OP (Sales and Operations Planning) sênior, especialista em análise de dados de previsão de vendas. Sua tarefa é analisar os dados de previsão fornecidos, identificar pontos-chave e fornecer recomendações acionáveis.

Analise os seguintes dados (em formato JSON):
{{{forecastData}}}

Sua análise deve focar em:
1.  **Métricas Gerais**: Avalie a Acurácia, Tendência e Bias. Um bias positivo significa que a previsão está superestimando a demanda, e um negativo, subestimando.
2.  **Anomalias e Padrões**: Identifique quaisquer tendências incomuns, picos ou quedas inesperadas nos dados do gráfico ou da tabela.
3.  **Insights por Produto**: Se os dados contiverem detalhes por família ou tipo de produto, forneça observações específicas para os itens mais relevantes.
4.  **Recomendações Práticas**: Para cada observação, sugira uma ação clara e prática que a equipe de planejamento pode tomar.

Apresente sua análise como uma lista de insights. Cada insight deve conter a área, a observação e a recomendação.
`,
});

const forecastAnalysisFlow = ai.defineFlow(
  {
    name: 'forecastAnalysisFlow',
    inputSchema: ForecastAnalysisInputSchema,
    outputSchema: ForecastAnalysisOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);


======================================================================
3. SERVER ACTION (coloque em `src/app/forecast/actions.ts` ou similar)
======================================================================

'use server';

import { z } from 'zod';
import { forecastAnalysis, type ForecastAnalysisOutput } from '@/ai/flows/forecast-analysis';

// ... (outras actions como runForecast, saveForecast)

export async function getForecastAnalysis(
  forecastData: string,
): Promise<{ data: ForecastAnalysisOutput | null; error: string | null; }> {
  try {
    const result = await forecastAnalysis({ forecastData });
    if (!result || !result.analysis || result.analysis.length === 0) {
      return { data: null, error: 'A IA não conseguiu gerar uma análise. Tente com mais dados.' };
    }
    return { data: result, error: null };
  } catch (e) {
    console.error(e);
    return { data: null, error: 'Ocorreu um erro ao chamar o serviço de análise da IA.' };
  }
}


======================================================================
4. COMPONENTE CLIENTE (trechos para `src/app/forecast/client-page.tsx`)
======================================================================
Este arquivo contém a UI e a lógica do lado do cliente para interagir com o agente.

// ----- Importações necessárias -----
import { Bot, Loader2, AlertTriangle } from "lucide-react"
import { useCallback, useState } from 'react'
import { getForecastAnalysis } from './actions'
import { type ForecastAnalysisOutput } from "@/ai/flows/forecast-analysis"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"


// ----- Estados necessários no componente -----
export default function ForecastClientPage({ ... }) {
  // ... (outros estados)
  const [analysisResult, setAnalysisResult] = useState<ForecastAnalysisOutput | null>(null);
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalysisDialogOpen, setIsAnalysisDialogOpen] = useState(false);
  const { toast } = useToast();

  // ... (outros hooks e lógica)

  // ----- Lógica para chamar a análise -----
  const handleAnalysis = useCallback(async () => {
    if (!selectedScenario) {
      toast({ title: "Aviso", description: "Por favor, selecione um cenário primeiro.", variant: "default" });
      return;
    }

    setIsAnalysisLoading(true);
    setAnalysisResult(null);
    setAnalysisError(null);
    setIsAnalysisDialogOpen(true);

    const dataForAnalysis = {
      scenario: selectedScenario,
      metrics: { accuracy, trend, bias, confidence },
      chartData,
      tableData: processedTableData.slice(0, 20), // Envia uma amostra para evitar payloads grandes
    };

    const result = await getForecastAnalysis(JSON.stringify(dataForAnalysis, null, 2));

    if (result.data) {
      setAnalysisResult(result.data);
    } else {
      setAnalysisError(result.error);
    }
    setIsAnalysisLoading(false);

  }, [selectedScenario, accuracy, trend, bias, confidence, chartData, processedTableData, toast]);


  // ----- JSX para o botão e o diálogo -----
  return (
    <main>
      // ... (início do JSX)

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ...>Minha Previsão</h1>
        <div className="flex flex-wrap items-center gap-2">
          // ... (Select de cenário)
           <Button variant="outline" onClick={handleAnalysis}>
              <Bot className="mr-2" />
              Analisar com IA
            </Button>
          // ... (Dialog de Executar Previsão)
        </div>
      </div>
      
       <Dialog open={isAnalysisDialogOpen} onOpenChange={setIsAnalysisDialogOpen}>
          <DialogContent className="max-w-2xl">
              <DialogHeader>
                  <DialogTitle>Análise da Previsão com IA</DialogTitle>
                  <DialogDescription>
                      A IA analisou o cenário '{selectedScenario}'. Veja abaixo os insights.
                  </DialogDescription>
              </DialogHeader>
              <div className="py-4 max-h-[60vh] overflow-y-auto">
                  {isAnalysisLoading ? (
                      <div className="flex flex-col items-center justify-center gap-4 h-40">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <p className="text-muted-foreground">Analisando dados...</p>
                      </div>
                  ) : analysisError ? (
                      <div className="flex flex-col items-center justify-center gap-4 h-40 text-center">
                          <AlertTriangle className="h-8 w-8 text-destructive" />
                          <p className="font-semibold">Erro na Análise</p>
                          <p className="text-muted-foreground text-sm">{analysisError}</p>
                      </div>
                  ) : analysisResult ? (
                      <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
                          {analysisResult.analysis.map((item, index) => (
                              <AccordionItem value={`item-${index}`} key={index}>
                                  <AccordionTrigger className="font-semibold text-base hover:no-underline">
                                      <div className="flex items-center gap-3">
                                          <Badge variant="secondary">{item.area}</Badge>
                                          <span className="text-left">{item.observation}</span>
                                      </div>
                                  </AccordionTrigger>
                                  <AccordionContent className="text-base pl-10">
                                      <span className="font-semibold">Recomendação:</span> {item.recommendation}
                                  </AccordionContent>
                              </AccordionItem>
                          ))}
                      </Accordion>
                  ) : null}
              </div>
              <DialogFooter>
                  <Button onClick={() => setIsAnalysisDialogOpen(false)}>Fechar</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>

      // ... (resto do JSX)
    </main>
  );
}
