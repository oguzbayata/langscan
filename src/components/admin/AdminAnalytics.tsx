import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/admin/AdminUi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";
import { formatPercent } from "@/lib/admin-data";
import { getAnalyticsFn } from "@/lib/analysis.functions";

const funnelColors = ["#2dd4bf", "#38bdf8", "#818cf8", "#a78bfa"];

export function AdminAnalytics() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => getAnalyticsFn(),
    refetchInterval: 10000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        Analitik yükleniyor...
      </div>
    );
  }

  if (isError || !data) {
    return <EmptyState title="Analitik yüklenemedi" description="Sunucu bağlantısını kontrol edin." />;
  }

  const { dailyAssessments, cefrDistribution, languageDistribution, funnelData, queryLog } =
    data;
  const hasAnyData =
    dailyAssessments.length > 0 ||
    cefrDistribution.some((c) => c.count > 0) ||
    queryLog.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analitik"
        description="Gerçek değerlendirme verileri — her sorgu kaydedilir"
      />

      {!hasAnyData ? (
        <EmptyState
          title="Henüz analitik verisi yok"
          description="Uygulamada ilk ses analizi yapıldığında grafikler ve sorgu günlüğü burada görünecek."
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Dönüşüm Hunisi</CardTitle>
                <CardDescription>Tahmini kullanıcı akışı</CardDescription>
              </CardHeader>
              <CardContent>
                {funnelData.length > 0 ? (
                  <>
                    <ChartContainer config={{ users: { label: "Kullanıcı", color: "var(--color-chart-1)" } }} className="h-[320px] w-full">
                      <FunnelChart>
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Funnel dataKey="users" data={funnelData} isAnimationActive>
                          {funnelData.map((_, i) => (
                            <Cell key={i} fill={funnelColors[i % funnelColors.length]} />
                          ))}
                          <LabelList position="right" fill="#64748b" stroke="none" dataKey="stage" />
                        </Funnel>
                      </FunnelChart>
                    </ChartContainer>
                    <div
                      className="mt-4 grid gap-2 text-center text-xs"
                      style={{ gridTemplateColumns: `repeat(${funnelData.length}, minmax(0, 1fr))` }}
                    >
                      {funnelData.map((f) => (
                        <div key={f.stage}>
                          <p className="font-semibold">{f.users.toLocaleString("tr-TR")}</p>
                          <p className="text-muted-foreground">{f.rate}%</p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <EmptyState title="Huni verisi yok" />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Test Trendi</CardTitle>
                <CardDescription>Günlük değerlendirme hacmi</CardDescription>
              </CardHeader>
              <CardContent>
                {dailyAssessments.length > 0 ? (
                  <ChartContainer config={{ count: { label: "Test", color: "var(--color-chart-3)" } }} className="h-[240px] w-full">
                    <BarChart data={dailyAssessments}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} width={40} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-chart-3)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <EmptyState title="Test trendi verisi yok" />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>CEFR Dağılımı</CardTitle>
                <CardDescription>Ana dil seviye dağılımı</CardDescription>
              </CardHeader>
              <CardContent>
                {cefrDistribution.some((c) => c.count > 0) ? (
                  <ChartContainer config={{ count: { label: "Değerlendirme", color: "var(--color-chart-4)" } }} className="h-[240px] w-full">
                    <BarChart data={cefrDistribution}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="level" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} width={40} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-chart-4)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <EmptyState title="CEFR dağılım verisi yok" />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dil Dağılımı</CardTitle>
                <CardDescription>Tespit edilen konuşma dilleri</CardDescription>
              </CardHeader>
              <CardContent>
                {languageDistribution.length > 0 ? (
                  <ChartContainer config={{ count: { label: "Sorgu", color: "var(--color-chart-2)" } }} className="h-[240px] w-full">
                    <BarChart data={languageDistribution} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" tickLine={false} axisLine={false} />
                      <YAxis dataKey="language" type="category" tickLine={false} axisLine={false} width={80} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-chart-2)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ChartContainer>
                ) : (
                  <EmptyState title="Dil dağılım verisi yok" />
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Sorgu Günlüğü</CardTitle>
              <CardDescription>
                Her analiz sorgusunun detaylı kaydı — {queryLog.length} kayıt
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tarih</TableHead>
                      <TableHead>Süre</TableHead>
                      <TableHead>Dil(ler)</TableHead>
                      <TableHead>CEFR</TableHead>
                      <TableHead>Hata</TableHead>
                      <TableHead>Güven</TableHead>
                      <TableHead>Karışık</TableHead>
                      <TableHead>Özet</TableHead>
                      <TableHead>Transkript</TableHead>
                      <TableHead>Geri Bildirim</TableHead>
                      <TableHead>Model</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {queryLog.map((q) => (
                      <TableRow key={q.id}>
                        <TableCell className="text-xs whitespace-nowrap">
                          {new Intl.DateTimeFormat("tr-TR", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          }).format(new Date(q.createdAt))}
                        </TableCell>
                        <TableCell className="text-xs">{q.durationSec}s</TableCell>
                        <TableCell className="text-xs max-w-[140px]">
                          <p className="font-medium">{q.primaryLanguage}</p>
                          <p className="text-muted-foreground truncate">{q.languages}</p>
                        </TableCell>
                        <TableCell className="font-semibold">{q.cefrLevel}</TableCell>
                        <TableCell className="text-xs">
                          {q.errorCount > 0 ? (
                            <span className="text-rose-600 font-medium">{q.errorCount} kelime</span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{formatPercent(q.confidence)}</TableCell>
                        <TableCell>
                          {q.isMixed ? (
                            <Badge variant="secondary" className="text-[10px]">Evet</Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Hayır</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px]">
                          <p>{q.mixSummary}</p>
                          <p className="text-muted-foreground mt-1 line-clamp-2">{q.executiveSummary}</p>
                        </TableCell>
                        <TableCell className="text-xs max-w-[200px] text-muted-foreground">
                          {q.transcriptPreview || "—"}
                        </TableCell>
                        <TableCell className="text-xs max-w-[160px]">{q.feedback}</TableCell>
                        <TableCell className="text-[10px] font-mono whitespace-nowrap">
                          {q.whisperModel}
                          <br />
                          {q.modelUsed}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
