import { useMemo, useState, useEffect } from "react";
import { ExternalLink, Palette, RotateCcw, Save, Eye } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminUi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAppDesign } from "@/contexts/AppDesignContext";
import {
  DEFAULT_APP_DESIGN,
  DESIGN_FIELD_LINKS,
  applyAppDesignToDocument,
  getDesignValue,
  isColorPath,
  isNumberPath,
  setDesignValue,
  type AppDesignConfig,
} from "@/lib/app-design";

const SECTIONS = [
  { id: "brand", label: "Marka", paths: ["brand.appName"] },
  {
    id: "copy",
    label: "Metinler",
    paths: DESIGN_FIELD_LINKS.filter((f) => f.path.startsWith("copy.")).map((f) => f.path),
  },
  {
    id: "colors",
    label: "Renkler",
    paths: DESIGN_FIELD_LINKS.filter((f) => f.path.startsWith("colors.")).map((f) => f.path),
  },
  {
    id: "layout",
    label: "Boyutlar",
    paths: DESIGN_FIELD_LINKS.filter((f) => f.path.startsWith("layout.")).map((f) => f.path),
  },
  {
    id: "chart",
    label: "Grafik",
    paths: DESIGN_FIELD_LINKS.filter((f) => f.path.startsWith("chart.")).map((f) => f.path),
  },
] as const;

function FieldEditor({
  path,
  design,
  onChange,
}: {
  path: string;
  design: AppDesignConfig;
  onChange: (path: string, value: string | number) => void;
}) {
  const meta = DESIGN_FIELD_LINKS.find((f) => f.path === path);
  const value = getDesignValue(design, path);

  if (!meta) return null;

  return (
    <div id={`field-${path.replace(/\./g, "-")}`} className="rounded-lg border p-4 space-y-3 scroll-mt-24">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <Label htmlFor={path} className="text-sm font-medium">
            {meta.label}
          </Label>
          <p className="text-xs text-muted-foreground mt-0.5">{meta.description}</p>
        </div>
        <a
          href={meta.preview}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-teal-600 hover:text-teal-700 font-medium shrink-0"
        >
          <Eye className="h-3 w-3" />
          Uygulamada gör
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {isColorPath(path) ? (
        <div className="flex items-center gap-3">
          <input
            id={path}
            type="color"
            value={String(value).startsWith("rgba") ? "#2dd4bf" : String(value)}
            onChange={(e) => onChange(path, e.target.value)}
            className="h-10 w-14 cursor-pointer rounded border bg-transparent p-1"
          />
          <Input
            value={String(value)}
            onChange={(e) => onChange(path, e.target.value)}
            className="font-mono text-sm flex-1"
            placeholder="#000000 veya rgba(...)"
          />
          <div
            className="h-10 w-10 rounded-md border shrink-0"
            style={{ background: String(value) }}
          />
        </div>
      ) : isNumberPath(path) ? (
        <Input
          id={path}
          type="number"
          value={Number(value)}
          onChange={(e) => onChange(path, Number(e.target.value))}
          min={0}
        />
      ) : (
        <Input
          id={path}
          value={String(value)}
          onChange={(e) => onChange(path, e.target.value)}
        />
      )}

      <p className="text-[10px] font-mono text-muted-foreground">Bağlantı: {meta.path}</p>
    </div>
  );
}

export function AdminDesign() {
  const { design, updateDesign, resetDesign } = useAppDesign();
  const [draft, setDraft] = useState(design);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(design);
  }, [design]);

  const hasChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(design),
    [draft, design],
  );

  const handleChange = (path: string, value: string | number) => {
    const next = setDesignValue(draft, path, value);
    setDraft(next);
    applyAppDesignToDocument(next);
    setSaved(false);
  };

  const handleSave = () => {
    updateDesign(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    resetDesign();
    setDraft(DEFAULT_APP_DESIGN);
    applyAppDesignToDocument(DEFAULT_APP_DESIGN);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasarım Yönetimi"
        description="Uygulamadaki tüm görsel öğeleri buradan düzenleyin. Değişiklikler anında uygulamaya yansır."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="gap-2" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
              Varsayılana Dön
            </Button>
            <Button
              size="sm"
              className="gap-2 bg-gradient-to-r from-teal-500 to-sky-600"
              onClick={handleSave}
              disabled={!hasChanges}
            >
              <Save className="h-4 w-4" />
              {saved ? "Kaydedildi" : "Kaydet & Uygula"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Önizleme Ekranları
            </CardTitle>
            <CardDescription className="text-xs">
              Her ekranı yeni sekmede açarak değişiklikleri kontrol edin
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { label: "Boşta (Mikrofon)", href: "/?preview=idle" },
              { label: "Kayıt", href: "/?preview=recording" },
              { label: "Analiz", href: "/?preview=analyzing" },
              { label: "Sonuçlar", href: "/?preview=results" },
            ].map(({ label, href }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-md border px-3 py-2 text-sm hover:bg-muted/50 transition-colors"
              >
                {label}
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
              </a>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Tabs defaultValue="brand">
            <TabsList className="flex flex-wrap h-auto gap-1">
              {SECTIONS.map((s) => (
                <TabsTrigger key={s.id} value={s.id}>
                  {s.label}
                </TabsTrigger>
              ))}
              <TabsTrigger value="map">Alan Haritası</TabsTrigger>
            </TabsList>

            {SECTIONS.map((section) => (
              <TabsContent key={section.id} value={section.id} className="space-y-3 mt-4">
                {section.paths.map((path) => (
                  <FieldEditor
                    key={path}
                    path={path}
                    design={draft}
                    onChange={handleChange}
                  />
                ))}
              </TabsContent>
            ))}

            <TabsContent value="map" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Tasarım — Uygulama Bağlantı Haritası</CardTitle>
                  <CardDescription>
                    Her ayarın uygulamada hangi öğeyi etkilediği ve önizleme linki
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="divide-y">
                    {DESIGN_FIELD_LINKS.map((field) => (
                      <div
                        key={field.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium">{field.label}</p>
                          <p className="text-xs text-muted-foreground">{field.description}</p>
                          <Badge variant="outline" className="mt-1 font-mono text-[10px] font-normal">
                            {field.path}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={`#field-${field.path.replace(/\./g, "-")}`}
                            className="text-xs text-teal-600 hover:underline"
                            onClick={(e) => {
                              e.preventDefault();
                              document
                                .getElementById(`field-${field.path.replace(/\./g, "-")}`)
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                          >
                            Düzenle
                          </a>
                          <a
                            href={field.preview}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Önizle
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
