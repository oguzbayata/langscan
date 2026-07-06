import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PageHeader, StatCard, EmptyState } from "@/components/admin/AdminUi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPercent } from "@/lib/admin-data";
import { getAnalyticsFn } from "@/lib/analysis.functions";
import { Brain, Database, CheckCircle2 } from "lucide-react";

export function AdminCalibration() {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => getAnalyticsFn(),
    refetchInterval: 10000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        Kalibrasyon verileri yükleniyor...
      </div>
    );
  }

  const m = data?.calibrationMetrics;
  const recent = data?.recentAssessments ?? [];
  const hasData = (m?.datasetSize ?? 0) > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Kalibrasyonu"
        description="Gerçek analiz oturumlarından türetilen metrikler"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Ort. Güven Skoru"
          value={formatPercent(m?.humanAgreement ?? null)}
          subtitle="değerlendirme başına"
          icon={<Brain className="h-4 w-4" />}
          accent="teal"
        />
        <StatCard
          title="Tahmini ±1 Seviye"
          value={formatPercent(m?.withinOneLevel ?? null)}
          subtitle="güven bandı"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="sky"
        />
        <StatCard
          title="Veri Seti"
          value={m && m.datasetSize > 0 ? m.datasetSize.toLocaleString("tr-TR") : "—"}
          subtitle={m && m.annotatedHours > 0 ? `${m.annotatedHours} saat ses` : "Kayıt yok"}
          icon={<Database className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard
          title="Aktif Modeller"
          value={String(m?.modelsActive.length ?? 0)}
          subtitle="pipeline bileşeni"
          icon={<Brain className="h-4 w-4" />}
          accent="violet"
        />
      </div>

      {!hasData ? (
        <EmptyState
          title="Henüz kalibrasyon verisi yok"
          description="İlk ses analizi tamamlandığında metrikler burada görünecek."
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Güven Dağılımı</CardTitle>
                <CardDescription>Ortalama model güveni</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Ortalama güven</span>
                    <span className="font-semibold text-teal-600">
                      {formatPercent(m?.humanAgreement ?? null)}
                    </span>
                  </div>
                  <Progress value={(m?.humanAgreement ?? 0) * 100} className="h-3" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Aktif Pipeline</CardTitle>
                <CardDescription>
                  {m?.lastCalibration
                    ? `Son analiz: ${new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(m.lastCalibration))}`
                    : "Analiz yapılmadı"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {m?.modelsActive.map((model) => (
                    <div
                      key={model}
                      className="flex items-center justify-between rounded-lg border px-4 py-3"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-sm font-medium">{model}</span>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        Aktif
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Son Değerlendirmeler</CardTitle>
              <CardDescription>Gerçek analiz kayıtları</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Dil</TableHead>
                    <TableHead>CEFR</TableHead>
                    <TableHead>Güven</TableHead>
                    <TableHead>Süre</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Dil Özeti</TableHead>
                    <TableHead>Geri Bildirim</TableHead>
                    <TableHead>Tarih</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-xs">
                        <p className="font-medium">{a.languageAnalysis?.primaryLanguage ?? "—"}</p>
                        {a.languageAnalysis?.isMixed && (
                          <Badge variant="outline" className="text-[10px] mt-0.5">Karışık</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold">{a.cefrLevel}</TableCell>
                      <TableCell>{formatPercent(a.confidence)}</TableCell>
                      <TableCell>{a.durationSec}s</TableCell>
                      <TableCell className="text-xs font-mono">{a.modelUsed}</TableCell>
                      <TableCell className="max-w-[180px] text-xs">
                        <p>{a.languageAnalysis?.mixSummary ?? "—"}</p>
                        <p className="text-muted-foreground mt-0.5 line-clamp-2">
                          {a.detailedAnalysis?.executiveSummary ?? ""}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs">{a.feedback}</TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Intl.DateTimeFormat("tr-TR", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(a.createdAt))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
