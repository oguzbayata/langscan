import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Key,
  Loader2,
  Mic,
  RefreshCw,
  Save,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/admin/AdminUi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DEFAULT_AI_SETTINGS, type AISettings } from "@/lib/analysis-types";
import {
  getAISettingsFn,
  setOpenAIApiKeyFn,
  testAIConnectionFn,
  updateAISettingsFn,
} from "@/lib/analysis.functions";
import { toast } from "sonner";

export function AdminModel() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["ai-settings"],
    queryFn: () => getAISettingsFn(),
  });

  const [draft, setDraft] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    if (data?.settings) setDraft(data.settings);
  }, [data?.settings]);

  const saveMutation = useMutation({
    mutationFn: (settings: Partial<AISettings>) => updateAISettingsFn({ data: settings }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast.success("Model ayarları kaydedildi");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const testMutation = useMutation({
    mutationFn: () => testAIConnectionFn(),
    onSuccess: (res) => {
      setTestResult({
        success: res.success,
        message: res.success ? (res.message ?? "OK") : (res.error ?? "Hata"),
      });
      if (res.success) toast.success("OpenAI bağlantısı başarılı");
    },
    onError: (e: Error) => setTestResult({ success: false, message: e.message }),
  });

  const saveKeyMutation = useMutation({
    mutationFn: (apiKey: string) => setOpenAIApiKeyFn({ data: { apiKey } }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["ai-settings"] });
      setApiKeyInput("");
      toast.success("API anahtarı kaydedildi");
      if (res.configured) {
        testMutation.mutate();
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const configured = data?.configured ?? false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Model"
        description="OpenAI Whisper + GPT-4o-mini ses analizi pipeline yapılandırması"
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => testMutation.mutate()}
              disabled={!configured || testMutation.isPending}
            >
              {testMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Bağlantıyı Test Et
            </Button>
            <Button
              size="sm"
              className="gap-2 bg-gradient-to-r from-teal-500 to-sky-600"
              onClick={() => saveMutation.mutate(draft)}
              disabled={saveMutation.isPending}
            >
              <Save className="h-4 w-4" />
              Kaydet
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Key className="h-4 w-4" />
              API Durumu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border p-4">
              {configured ? (
                <CheckCircle2 className="h-8 w-8 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="h-8 w-8 text-rose-500 shrink-0" />
              )}
              <div>
                <p className="font-medium">
                  {configured ? "OpenAI API bağlı" : "API anahtarı eksik"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {configured && data?.maskedApiKey ? (
                    <>
                      Aktif anahtar: <code className="bg-muted px-1 rounded">{data.maskedApiKey}</code>
                      {data.apiKeySource === "env" && " (.env dosyasından)"}
                      {data.apiKeySource === "runtime" && " (admin panelinden)"}
                    </>
                  ) : (
                    <>
                      Proje kökünde <code className="bg-muted px-1 rounded">.env</code> dosyasına{" "}
                      <code className="bg-muted px-1 rounded">OPENAI_API_KEY=sk-...</code> ekleyin
                      veya aşağıdan girin.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="api-key">API Anahtarı</Label>
              <div className="flex gap-2">
                <Input
                  id="api-key"
                  type="password"
                  placeholder="sk-proj-..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  autoComplete="off"
                />
                <Button
                  variant="secondary"
                  disabled={apiKeyInput.length < 10 || saveKeyMutation.isPending}
                  onClick={() => saveKeyMutation.mutate(apiKeyInput)}
                >
                  {saveKeyMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Kaydet"
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Not: Anahtarı <code className="bg-muted px-1 rounded">.env.example</code> değil,{" "}
                <code className="bg-muted px-1 rounded">.env</code> dosyasına yazın. Sunucuyu
                yeniden başlatmanız gerekir.
              </p>
            </div>

            {testResult && (
              <div
                className={`rounded-lg border p-3 text-sm ${
                  testResult.success
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                {testResult.message}
              </div>
            )}

            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="secondary">Toplam analiz: {data?.totalAssessments ?? 0}</Badge>
              <Badge variant="outline">Whisper → Transcript</Badge>
              <Badge variant="outline">GPT → CEFR skoru</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bot className="h-4 w-4" />
              Pipeline Akışı
            </CardTitle>
            <CardDescription>Ses kaydı → analiz → sonuç</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              {[
                { step: "1", title: "Ses Kaydı", desc: "Kullanıcı mikrofonla konuşur (herhangi bir dil)" },
                { step: "2", title: "Whisper STT", desc: "Otomatik dil algılama + transkripsiyon" },
                { step: "3", title: "GPT-4o-mini", desc: "Dil tespiti + CEFR + karışık dil analizi" },
                { step: "4", title: "Sonuç", desc: "Dil bazlı seviye + radar chart + geri bildirim" },
              ].map((item) => (
                <li key={item.step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-500/15 text-xs font-bold text-teal-700">
                    {item.step}
                  </span>
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mic className="h-4 w-4" />
            Model Ayarları
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Yükleniyor...
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Chat Model (CEFR analizi)</Label>
                  <Input
                    value={draft.chatModel}
                    onChange={(e) => setDraft((d) => ({ ...d, chatModel: e.target.value }))}
                    placeholder="gpt-4o-mini"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Whisper Model (STT)</Label>
                  <Input
                    value={draft.whisperModel}
                    onChange={(e) => setDraft((d) => ({ ...d, whisperModel: e.target.value }))}
                    placeholder="whisper-1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Whisper Dil (STT)</Label>
                  <Input
                    value={draft.language}
                    onChange={(e) => setDraft((d) => ({ ...d, language: e.target.value }))}
                    placeholder="auto"
                  />
                  <p className="text-xs text-muted-foreground">
                    <code className="bg-muted px-1 rounded">auto</code> = otomatik dil algılama (çok dilli
                    mod için önerilir)
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Min. Kayıt (sn)</Label>
                  <Input
                    type="number"
                    value={draft.minDurationSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, minDurationSec: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max. Kayıt (sn)</Label>
                  <Input
                    type="number"
                    value={draft.maxDurationSec}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, maxDurationSec: Number(e.target.value) }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Sistem Prompt (CEFR değerlendirme)</Label>
                <Textarea
                  value={draft.systemPrompt}
                  onChange={(e) => setDraft((d) => ({ ...d, systemPrompt: e.target.value }))}
                  rows={12}
                  className="font-mono text-xs"
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
