import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  ArrowRight,
  FileImage,
  Film,
  LoaderCircle,
  LogIn,
  LogOut,
  Play,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";

const SHOWCASE_BUCKET = "showcase";
const MAX_FILE_SIZE = 500 * 1024 * 1024;

type ShowcaseItem = Tables<"showcase_items">;

function mediaUrl(item: ShowcaseItem) {
  const backendUrl = import.meta.env.VITE_SUPABASE_URL as string;
  return `${backendUrl}/functions/v1/showcase-media?path=${encodeURIComponent(item.storage_path)}`;
}

function fileLabel(file: File) {
  return `${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ShowcaseSection() {
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [roleLoading, setRoleLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: items = [], isLoading, error } = useQuery({
    queryKey: ["showcase-items"],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from("showcase_items")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (queryError) throw queryError;
      return data;
    },
  });

  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "start", loop: false });
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setUser(data.session?.user ?? null);
        setAuthLoading(false);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      setRoleLoading(false);
      return;
    }

    let active = true;
    setRoleLoading(true);

    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data, error: roleError }) => {
        if (!active) return;
        setIsAdmin(Boolean(data && !roleError));
        setRoleLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!emblaApi) return;

    emblaApi.reInit({ align: "start", loop: items.length > 1 });

    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect).on("reInit", onSelect);
    onSelect();

    return () => {
      emblaApi.off("select", onSelect).off("reInit", onSelect);
    };
  }, [emblaApi, items.length]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index: number) => emblaApi?.scrollTo(index), [emblaApi]);

  const handleCarouselKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, video")) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollPrev();
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollNext();
    }
  };

  const handleSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setSigningIn(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setSigningIn(false);

    if (signInError) {
      toast.error("Anmeldung fehlgeschlagen", {
        description: "Bitte prüfe E-Mail-Adresse und Passwort.",
      });
      return;
    }

    setPassword("");
    setShowLogin(false);
    toast.success("Erfolgreich angemeldet");
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setFile(null);
    setShowLogin(false);
  };

  const chooseFile = (selected: File | undefined) => {
    if (!selected) return;
    if (!selected.type.startsWith("video/") && !selected.type.startsWith("image/")) {
      toast.error("Bitte wähle eine Video- oder Bilddatei aus.");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      toast.error("Die Datei ist größer als 500 MB.");
      return;
    }

    setFile(selected);
    if (!title.trim()) {
      setTitle(selected.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    }
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    chooseFile(event.dataTransfer.files[0]);
  };

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !isAdmin || !file || !title.trim()) return;

    setUploading(true);
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const storagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const mediaType = file.type.startsWith("video/") ? "video" : "image";

    const { error: storageError } = await supabase.storage
      .from(SHOWCASE_BUCKET)
      .upload(storagePath, file, { contentType: file.type, upsert: false });

    if (storageError) {
      setUploading(false);
      toast.error("Datei konnte nicht hochgeladen werden", { description: storageError.message });
      return;
    }

    const { error: insertError } = await supabase.from("showcase_items").insert({
      title: title.trim(),
      description: description.trim(),
      media_type: mediaType,
      storage_path: storagePath,
      mime_type: file.type,
      sort_order: items.length,
    });

    if (insertError) {
      await supabase.storage.from(SHOWCASE_BUCKET).remove([storagePath]);
      setUploading(false);
      toast.error("Arbeitsprobe konnte nicht gespeichert werden", { description: insertError.message });
      return;
    }

    setUploading(false);
    setTitle("");
    setDescription("");
    setFile(null);
    formRef.current?.reset();
    await queryClient.invalidateQueries({ queryKey: ["showcase-items"] });
    toast.success(`${mediaType === "video" ? "Video" : "Bild"} zum Showcase hinzugefügt`);
  };

  const handleDelete = async (item: ShowcaseItem) => {
    if (!window.confirm(`„${item.title}“ wirklich aus dem Showcase entfernen?`)) return;

    setDeletingId(item.id);
    const { error: deleteError } = await supabase.from("showcase_items").delete().eq("id", item.id);

    if (deleteError) {
      setDeletingId(null);
      toast.error("Arbeitsprobe konnte nicht entfernt werden", { description: deleteError.message });
      return;
    }

    await supabase.storage.from(SHOWCASE_BUCKET).remove([item.storage_path]);
    setDeletingId(null);
    await queryClient.invalidateQueries({ queryKey: ["showcase-items"] });
    toast.success("Arbeitsprobe entfernt");
  };

  return (
    <section id="showcase" className="w-full max-w-[90rem] mx-auto px-8 md:px-12 py-16 md:py-24" aria-labelledby="showcase-heading">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6 }}
      >
        <div className="mb-10 md:mb-14">
          <p className="text-orange font-['Rubik'] text-sm font-medium uppercase tracking-[0.2em] mb-3">Ausgewählte Produktionen</p>
          <h2 id="showcase-heading" className="font-['Rubik'] text-4xl md:text-6xl uppercase leading-none tracking-tight">
            Showreels &<br />Arbeitsproben
          </h2>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-8 xl:gap-12 items-start">
          <aside className="border border-primary/20 bg-card/60 p-6 rounded-lg" aria-label="Showcase-Verwaltung">
            {authLoading || roleLoading ? (
              <div className="flex items-center gap-3 text-sm text-muted-foreground py-4">
                <LoaderCircle className="animate-spin" aria-hidden="true" /> Verwaltung wird geladen …
              </div>
            ) : user && isAdmin ? (
              <>
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div>
                    <h3 className="font-medium uppercase tracking-wide">Medien hinzufügen</h3>
                    <p className="text-sm text-muted-foreground mt-1">Video oder Bild als neue Folie</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={handleSignOut} aria-label="Abmelden">
                    <LogOut aria-hidden="true" />
                  </Button>
                </div>

                <form ref={formRef} onSubmit={handleUpload} className="space-y-4">
                  <label
                    className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-primary/40 bg-secondary/45 px-4 py-6 text-center transition-colors hover:bg-secondary focus-within:ring-2 focus-within:ring-ring"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept="video/*,image/*"
                      className="sr-only"
                      onChange={(event) => chooseFile(event.target.files?.[0])}
                      disabled={uploading}
                    />
                    {file ? <FileImage className="mb-3 text-primary" aria-hidden="true" /> : <Upload className="mb-3 text-primary" aria-hidden="true" />}
                    <span className="text-sm font-medium break-all">{file ? fileLabel(file) : "Datei auswählen oder hier ablegen"}</span>
                    <span className="text-xs text-muted-foreground mt-2">MP4, WebM, JPG, PNG und mehr · max. 500 MB</span>
                  </label>

                  {file && (
                    <button type="button" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setFile(null)}>
                      <X className="size-3" aria-hidden="true" /> Auswahl entfernen
                    </button>
                  )}

                  <div className="space-y-2">
                    <label htmlFor="showcase-title" className="text-sm font-medium">Titel</label>
                    <input
                      id="showcase-title"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      required
                      maxLength={120}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="Titel der Produktion"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="showcase-description" className="text-sm font-medium">Beschreibung <span className="font-normal text-muted-foreground">(optional)</span></label>
                    <textarea
                      id="showcase-description"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      rows={4}
                      maxLength={500}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="Rolle, Medium oder kurzer Kontext"
                    />
                  </div>

                  <Button type="submit" className="w-full" disabled={!file || !title.trim() || uploading}>
                    {uploading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
                    {uploading ? "Wird hochgeladen …" : "Zum Showcase hinzufügen"}
                  </Button>
                </form>
              </>
            ) : (
              <>
                <Film className="text-primary mb-5" aria-hidden="true" />
                <h3 className="font-medium uppercase tracking-wide mb-2">Showcase verwalten</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-5">
                  Nach der Anmeldung kannst du Videos und Bilder hochladen und Arbeitsproben entfernen.
                </p>

                {user && !isAdmin && (
                  <p className="text-sm text-destructive mb-4">Dieses Konto hat keine Verwaltungsrechte.</p>
                )}

                {showLogin ? (
                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-2">
                      <label htmlFor="showcase-email" className="text-sm font-medium">E-Mail</label>
                      <input
                        id="showcase-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="showcase-password" className="text-sm font-medium">Passwort</label>
                      <input
                        id="showcase-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={signingIn}>
                      {signingIn ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
                      {signingIn ? "Anmeldung läuft …" : "Anmelden"}
                    </Button>
                  </form>
                ) : (
                  <Button type="button" variant="outline" className="w-full" onClick={() => setShowLogin(true)}>
                    <LogIn aria-hidden="true" /> Zur Verwaltung anmelden
                  </Button>
                )}
              </>
            )}
          </aside>

          <div
            className="min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            role="region"
            aria-roledescription="Karussell"
            aria-label="Arbeitsproben"
            tabIndex={0}
            onKeyDown={handleCarouselKeys}
          >
            {isLoading ? (
              <div className="aspect-[16/10] rounded-lg bg-secondary/60 flex items-center justify-center">
                <LoaderCircle className="animate-spin text-primary" aria-label="Arbeitsproben werden geladen" />
              </div>
            ) : error ? (
              <div className="aspect-[16/10] rounded-lg border border-destructive/30 bg-card/60 flex items-center justify-center p-8 text-center">
                <p className="text-muted-foreground">Die Arbeitsproben konnten nicht geladen werden. Bitte versuche es später erneut.</p>
              </div>
            ) : items.length === 0 ? (
              <div className="h-[360px] sm:aspect-[16/10] sm:h-auto rounded-lg border border-primary/20 bg-secondary/35 flex flex-col items-center justify-center p-8 text-center">
                <div className="size-16 rounded-full border border-primary/30 flex items-center justify-center mb-6">
                  <Play className="text-primary ml-1" aria-hidden="true" />
                </div>
                <h3 className="text-xl uppercase tracking-wide mb-3">Deine Produktionen im Mittelpunkt</h3>
                <p className="max-w-md text-muted-foreground text-sm leading-relaxed">
                  Hier erscheinen deine Showreels und Bilder als interaktive Slides. Melde dich links an, um die erste Arbeitsprobe hinzuzufügen.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-hidden rounded-lg bg-primary" ref={emblaRef}>
                  <div className="flex">
                    {items.map((item, index) => (
                      <div
                        className="min-w-0 flex-[0_0_100%]"
                        key={item.id}
                        role="group"
                        aria-roledescription="Folie"
                        aria-label={`${index + 1} von ${items.length}: ${item.title}`}
                      >
                        <div className="h-[280px] sm:aspect-[16/10] sm:h-auto w-full bg-primary flex items-center justify-center overflow-hidden">
                          {item.media_type === "video" ? (
                            <video
                              src={mediaUrl(item)}
                              className="h-full w-full object-contain"
                              controls
                              playsInline
                              preload="metadata"
                              aria-label={item.title}
                            />
                          ) : (
                            <img src={mediaUrl(item)} alt={item.title} className="h-full w-full object-contain" loading={index === 0 ? "eager" : "lazy"} />
                          )}
                        </div>
                        <div className="bg-card/75 border-x border-b border-primary/15 px-5 py-5 md:px-7 md:py-6 flex items-start justify-between gap-6">
                          <div>
                            <h3 className="font-['Rubik'] text-lg md:text-xl font-medium uppercase">{item.title}</h3>
                            {item.description && <p className="text-sm text-muted-foreground leading-relaxed mt-2 max-w-2xl">{item.description}</p>}
                          </div>
                          {isAdmin && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="shrink-0 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === item.id}
                            >
                              {deletingId === item.id ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
                              Entfernen
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 mt-5">
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="icon" onClick={scrollPrev} aria-label="Vorherige Arbeitsprobe">
                      <ArrowLeft aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" onClick={scrollNext} aria-label="Nächste Arbeitsprobe">
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                  <p className="text-sm font-medium tabular-nums" aria-live="polite">
                    {String(selectedIndex + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                  </p>
                </div>

                <div className="flex gap-2 mt-5 overflow-x-auto pb-2" aria-label="Arbeitsprobe auswählen">
                  {items.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollTo(index)}
                      className={`shrink-0 rounded-md border px-3 py-2 text-xs uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        selectedIndex === index ? "border-primary bg-primary text-primary-foreground" : "border-primary/20 bg-card/50 hover:bg-secondary"
                      }`}
                      aria-label={`Folie ${index + 1}: ${item.title}`}
                      aria-current={selectedIndex === index ? "true" : undefined}
                    >
                      <span className="inline-flex items-center gap-2">
                        {item.media_type === "video" ? <Film className="size-3.5" aria-hidden="true" /> : <FileImage className="size-3.5" aria-hidden="true" />}
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
