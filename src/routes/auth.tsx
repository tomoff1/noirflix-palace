import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

const EmailSchema = z.string().trim().email("Email invalide").max(254);
const PasswordSchema = z.string().min(8, "Mot de passe : 8 caractères min").max(128);
const NameSchema = z.string().trim().min(1, "Nom requis").max(60).regex(/^[^<>]*$/, "Caractères interdits");
const OtpSchema = z.string().trim().regex(/^\d{6,8}$/, "Entre le code complet reçu par email");



function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [loadedAt] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);


  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const e1 = EmailSchema.safeParse(email);
    if (!e1.success) return toast.error(e1.error.issues[0].message);
    if (!password) return toast.error("Mot de passe requis");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: e1.data, password });
    setLoading(false);
    fetch("/api/public/log-login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: e1.data, success: !error }),
    }).catch(() => {});
    if (error) return toast.error(error.message);
    toast.success("Connecté !");
    navigate({ to: "/" });
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (website) return; // honeypot
    if (Date.now() - loadedAt < 1500) return toast.error("Trop rapide, réessaie.");
    const parsed = z.object({ email: EmailSchema, password: PasswordSchema, name: NameSchema })
      .safeParse({ email, password, name });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setLoading(true);
    setEmail(parsed.data.email);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { display_name: parsed.data.name },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setOtpStep(true);
    setResendCooldown(45);
    const t = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) { clearInterval(t); return 0; }
        return s - 1;
      });
    }, 1000);
    toast.success("Code envoyé par email ✉️");
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = OtpSchema.safeParse(otpCode);
    if (!c.success) return toast.error(c.error.issues[0].message);
    setLoading(true);
    const verifiedEmail = EmailSchema.safeParse(email);
    if (!verifiedEmail.success) return toast.error(verifiedEmail.error.issues[0].message);
    const { error } = await supabase.auth.verifyOtp({
      email: verifiedEmail.data,
      token: c.data,
      type: "signup",
    });
    setLoading(false);
    if (error) return toast.error("Code invalide ou expiré");
    toast.success("Email confirmé 🎉");
    navigate({ to: "/" });
  };

  const resendCode = async () => {
    if (resendCooldown > 0) return;
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) return toast.error(error.message);
    toast.success("Nouveau code envoyé");
    setResendCooldown(45);
    const t = setInterval(() => {
      setResendCooldown((s) => {
        if (s <= 1) { clearInterval(t); return 0; }
        return s - 1;
      });
    }, 1000);
  };


  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) return toast.error("Erreur Google");
    if (result.redirected) return;
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1920')] bg-cover bg-center opacity-20" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/90 to-background" />
      <div className="relative w-full max-w-md gradient-card p-8 rounded-lg shadow-card border border-border">
        <Link to="/" className="flex justify-center mb-6">
          <Logo size={44} />
        </Link>
        {otpStep ? (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-xl font-bold">Vérifie ton email</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Saisis le code complet reçu à<br />
                <span className="text-foreground font-medium break-all">{email}</span>
              </p>
            </div>
            <form onSubmit={verifyCode} className="space-y-4">
              <div>
                <Label>Code de confirmation</Label>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6,8}"
                  maxLength={8}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  className="text-center text-2xl tracking-[0.35em] font-mono"
                  placeholder="••••••"
                />
              </div>
              <Button type="submit" className="w-full shadow-red" disabled={loading || otpCode.length < 6}>
                Vérifier
              </Button>
            </form>
            <div className="flex items-center justify-between text-xs">
              <button type="button" onClick={() => { setOtpStep(false); setOtpCode(""); }} className="text-muted-foreground hover:text-foreground">
                ← Modifier l'email
              </button>
              <button type="button" onClick={resendCode} disabled={resendCooldown > 0} className="text-primary hover:underline disabled:opacity-50 disabled:no-underline">
                {resendCooldown > 0 ? `Renvoyer (${resendCooldown}s)` : "Renvoyer le code"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <Tabs defaultValue="signin">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="signin">Connexion</TabsTrigger>
                <TabsTrigger value="signup">Inscription</TabsTrigger>
              </TabsList>
              <TabsContent value="signin">
                <form onSubmit={signIn} className="space-y-4">
                  <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                  <div><Label>Mot de passe</Label><Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                  <Button type="submit" className="w-full shadow-red" disabled={loading}>Se connecter</Button>
                </form>
              </TabsContent>
              <TabsContent value="signup">
                <form onSubmit={signUp} className="space-y-4" autoComplete="off">
                  <input
                    type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
                    value={website} onChange={(e) => setWebsite(e.target.value)}
                    style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
                  />
                  <div><Label>Nom d'affichage</Label><Input required value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div><Label>Email</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                  <div><Label>Mot de passe</Label><Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                  <Button type="submit" className="w-full shadow-red" disabled={loading}>Créer un compte</Button>
                </form>
              </TabsContent>
            </Tabs>
            <div className="my-6 flex items-center gap-3"><div className="h-px bg-border flex-1" /><span className="text-xs text-muted-foreground">OU</span><div className="h-px bg-border flex-1" /></div>
            <Button variant="secondary" className="w-full" onClick={google}>Continuer avec Google</Button>
          </>
        )}

      </div>
    </div>
  );
}
