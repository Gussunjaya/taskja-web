import { LogIn, Mail, Lock, UserPlus, KeyRound, Eye, EyeOff, User } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/use-auth'
import { readReturnPath } from '@/features/auth/auth-navigation'
import { Brand } from '@/shared/layout/Brand'
import { useNow } from '@/shared/hooks/use-now'
import { formatWitaLongDate, formatWitaTime, getWitaGreeting } from '@/shared/lib/wita-date'
import { useToast } from '@/shared/store/use-toast-store'

import { motion } from 'framer-motion'
import { StaggerList, StaggerItem } from '@/components/motion/StaggerList'
import { CursorSpotlight } from '@/components/motion/CursorSpotlight'
import { TiltCard } from '@/components/motion/TiltCard'
import { MagneticWrapper } from '@/components/motion/MagneticWrapper'
import { useReducedMotion } from '@/hooks/useReducedMotion'

type AuthMode = 'sign-in' | 'sign-up' | 'forgot-password'

function translateAuthError(error: unknown): string {
  if (typeof error !== 'object' || error === null) return 'Terjadi kesalahan. Coba lagi.'
  const code = (error as { code?: string }).code || ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau kata sandi salah.'
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk.'
    case 'auth/weak-password':
      return 'Kata sandi terlalu pendek (minimal 6 karakter).'
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.'
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.'
    default:
      return error instanceof Error ? error.message : 'Gagal memproses autentikasi.'
  }
}

export function LoginPage() {
  const { status, user, configError, signIn, signInWithEmail, signUpWithEmail, resetPassword } = useAuth()
  const location = useLocation()
  const now = useNow(30_000)
  const { notify } = useToast()
  const isReducedMotion = useReducedMotion()
  
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  if (status === 'signed-in' && user !== null) {
    return <Navigate to={readReturnPath(location.state)} replace />
  }

  const handleGoogleSignIn = async (): Promise<void> => {
    setPending(true)
    try {
      await signIn()
    } catch (error) {
      notify({
        title: 'Masuk dengan Google gagal',
        description: translateAuthError(error),
        tone: 'danger',
      })
    } finally {
      setPending(false)
    }
  }

  const isValidEmail = (email: string): boolean => {
    const trimmed = email.trim()
    if (!trimmed.includes('@') || !trimmed.includes('.')) return false
    const [local, domain] = trimmed.split('@')
    if (!local || !domain) return false
    if (!domain.includes('.')) return false
    const domainParts = domain.split('.')
    if (domainParts.some((part) => part.length === 0)) return false
    return true
  }

  const isStrongPassword = (password: string): string | null => {
    if (password.length < 8) return 'Kata sandi minimal 8 karakter.'
    if (!/[A-Z]/.test(password)) return 'Kata sandi harus mengandung minimal 1 huruf besar.'
    if (!/[a-z]/.test(password)) return 'Kata sandi harus mengandung minimal 1 huruf kecil.'
    if (!/[0-9]/.test(password)) return 'Kata sandi harus mengandung minimal 1 angka.'
    if (!/[^A-Za-z0-9]/.test(password)) return 'Kata sandi harus mengandung minimal 1 simbol (!@#$%^&* dll).'
    return null
  }

  const handleSubmitEmail = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setEmailError(null)
    setNameError(null)
    setPasswordError(null)

    if (!isValidEmail(email)) {
      setEmailError('Format email tidak valid (harus mengandung @ dan .)')
      return
    }

    if (mode === 'sign-up') {
      const trimmedName = name.trim()
      if (!trimmedName) {
        setNameError('Nama wajib diisi.')
        return
      }
      if (trimmedName.length < 2) {
        setNameError('Nama minimal 2 karakter.')
        return
      }
      if (trimmedName.length > 80) {
        setNameError('Nama maksimal 80 karakter.')
        return
      }
    }

    if (mode !== 'forgot-password') {
      const pwdError = isStrongPassword(password)
      if (pwdError) {
        setPasswordError(pwdError)
        return
      }
    }

    setPending(true)
    try {
      if (mode === 'sign-in') {
        await signInWithEmail(email, password)
      } else if (mode === 'sign-up') {
        await signUpWithEmail(email, password, name.trim())
      } else {
        await resetPassword(email)
        notify({
          title: 'Email Pemulihan Terkirim',
          description: `Instruksi pemulihan kata sandi telah dikirim ke ${email}`,
          tone: 'success',
        })
        setMode('sign-in')
      }
    } catch (error) {
      const msg = translateAuthError(error)
      setEmailError(msg)
      notify({
        title: mode === 'sign-up' ? 'Pendaftaran Gagal' : 'Gagal Masuk',
        description: msg,
        tone: 'danger',
      })
    } finally {
      setPending(false)
    }
  }

  const blocked = configError !== null

  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      <section className="flex flex-col px-5 py-6 sm:px-10 sm:py-9">
        <StaggerList staggerDelay={isReducedMotion ? 0 : 0.08}>
          <StaggerItem>
            <MagneticWrapper className="magnetic-wrapper">
              <div>
                <Brand />
              </div>
            </MagneticWrapper>
          </StaggerItem>
          
          <StaggerItem>
            <div className="flex flex-1 items-center justify-center py-10">
              <div className="w-full max-w-[26rem]">
                <h1 className="font-display text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-balance sm:text-[2.125rem]">
                  Satu ruang untuk task dan habit harianmu.
                </h1>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">
                  Tenggat, prioritas, streak, dan riwayat check-in tersimpan di satu tempat — dihitung pada WITA.
                </p>

                {/* Auth Mode Toggle Tabs */}
                <div className="mt-6 flex rounded-xl bg-card-soft p-1 border border-border/60">
                  <motion.button
                    type="button"
                    onClick={() => { setMode('sign-in'); setEmailError(null) }}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-all ${
                      mode === 'sign-in'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    whileHover={isReducedMotion ? {} : { scale: 1.02 }}
                    whileTap={isReducedMotion ? {} : { scale: 0.98 }}
                    transition={isReducedMotion ? {} : { type: 'spring', stiffness: 400, damping: 17 }}
                  >
                    Masuk
                  </motion.button>
                  <motion.button
                    type="button"
                    onClick={() => { setMode('sign-up'); setEmailError(null) }}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-all ${
                      mode === 'sign-up'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    whileHover={isReducedMotion ? {} : { scale: 1.02 }}
                    whileTap={isReducedMotion ? {} : { scale: 0.98 }}
                    transition={isReducedMotion ? {} : { type: 'spring', stiffness: 400, damping: 17 }}
                  >
                    Daftar Akun
                  </motion.button>
                </div>

                {/* Email Form */}
                <form onSubmit={(e) => void handleSubmitEmail(e)} className="mt-4 space-y-3">
                  <div className="form-field-focus">
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        disabled={blocked || pending}
                        className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                        aria-invalid={emailError ? 'true' : 'false'}
                      />
                    </div>
                  </div>

                  {mode === 'sign-up' && (
                    <div className="form-field-focus">
                      <label className="block text-xs font-medium text-muted-foreground mb-1">Nama</label>
                      <div className="relative">
                        <User className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Nama lengkap"
                          disabled={blocked || pending}
                          className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-3 text-sm placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                          aria-invalid={nameError ? 'true' : 'false'}
                        />
                      </div>
                      {nameError && (
                        <motion.p
                          role="alert"
                          className="mt-1 text-xs text-destructive font-medium"
                          initial={isReducedMotion ? {} : { x: 0 }}
                          animate={isReducedMotion ? {} : { x: [0, -8, 8, -4, 4, 0] }}
                          transition={isReducedMotion ? {} : { duration: 0.4, ease: [0.36, 0.07, 0.19, 0.97] }}
                        >
                          {nameError}
                        </motion.p>
                      )}
                    </div>
                  )}

                  {mode !== 'forgot-password' && (
                    <div className="form-field-focus">
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs font-medium text-muted-foreground">Kata Sandi</label>
                        {mode === 'sign-in' && (
                          <button
                            type="button"
                            onClick={() => setMode('forgot-password')}
                            className="text-[0.75rem] font-medium text-accent hover:underline"
                          >
                            Lupa?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          disabled={blocked || pending}
                          className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-12 text-sm placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
                          aria-invalid={passwordError ? 'true' : 'false'}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                          aria-pressed={showPassword}
                        >
                          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                      {passwordError && (
                        <motion.p
                          role="alert"
                          className="mt-1 text-xs text-destructive font-medium"
                          initial={isReducedMotion ? {} : { x: 0 }}
                          animate={isReducedMotion ? {} : { x: [0, -8, 8, -4, 4, 0] }}
                          transition={isReducedMotion ? {} : { duration: 0.4, ease: [0.36, 0.07, 0.19, 0.97] }}
                        >
                          {passwordError}
                        </motion.p>
                      )}
                    </div>
                  )}

                  {emailError && (
                    <motion.p
                      role="alert"
                      className="text-xs text-destructive font-medium"
                      initial={isReducedMotion ? {} : { x: 0 }}
                      animate={isReducedMotion ? {} : { x: [0, -8, 8, -4, 4, 0] }}
                      transition={isReducedMotion ? {} : { duration: 0.4, ease: [0.36, 0.07, 0.19, 0.97] }}
                    >
                      {emailError}
                    </motion.p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={blocked || pending || status === 'loading'}
                    className="cta-press w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    whileHover={isReducedMotion ? {} : { scale: 1.01 }}
                    whileTap={isReducedMotion ? {} : { scale: 0.97 }}
                    transition={isReducedMotion ? {} : { type: 'spring', stiffness: 400, damping: 17 }}
                  >
                    {mode === 'sign-in' && <LogIn className="size-4" />}
                    {mode === 'sign-up' && <UserPlus className="size-4" />}
                    {mode === 'forgot-password' && <KeyRound className="size-4" />}
                    {pending
                      ? 'Memproses…'
                      : mode === 'sign-in'
                      ? 'Masuk dengan Email'
                      : mode === 'sign-up'
                      ? 'Buat Akun Baru'
                      : 'Kirim Email Pemulihan'}
                  </motion.button>
                </form>

                <div className="relative my-5 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border/80" />
                  </div>
                  <span className="relative bg-background px-3 text-[0.6875rem] uppercase tracking-wider text-muted-foreground">
                    Atau
                  </span>
                </div>

                <motion.button
                  type="button"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-card-soft focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={blocked || pending || status === 'loading'}
                  onClick={() => {
                    void handleGoogleSignIn()
                  }}
                  whileHover={isReducedMotion ? {} : { scale: 1.01 }}
                  whileTap={isReducedMotion ? {} : { scale: 0.97 }}
                  transition={isReducedMotion ? {} : { type: 'spring', stiffness: 400, damping: 17 }}
                >
                  <LogIn aria-hidden="true" className="size-4" />
                  Masuk dengan Google
                </motion.button>

                {configError ? (
                  <motion.p
                    role="alert"
                    className="mt-3 max-w-sm rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[0.75rem] leading-relaxed text-destructive"
                    initial={isReducedMotion ? {} : { opacity: 0, y: 10 }}
                    animate={isReducedMotion ? {} : { opacity: 1, y: 0 }}
                    transition={isReducedMotion ? {} : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {configError}
                  </motion.p>
                ) : (
                  <motion.p
                    className="mt-3 text-[0.75rem] leading-relaxed text-muted-foreground text-center sm:text-left"
                    initial={isReducedMotion ? {} : { opacity: 0, y: 10 }}
                    animate={isReducedMotion ? {} : { opacity: 1, y: 0 }}
                    transition={isReducedMotion ? {} : { duration: 0.3, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  >
                    Data tersimpan aman di Cloud Firestore (WITA Asia/Makassar).
                  </motion.p>
                )}
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <p className="text-[0.6875rem] text-muted-foreground">
              Taskja <span className="tabular">v0.1.0</span>
            </p>
          </StaggerItem>
        </StaggerList>
      </section>

      <aside
        aria-hidden="true"
        className="relative hidden flex-col overflow-hidden border-l border-border bg-card-soft p-10 lg:flex"
      >
        <CursorSpotlight className="flex grow flex-col justify-between">
          <p className="text-[0.6875rem] font-semibold tracking-wide text-muted-foreground">
            Waktu Indonesia Tengah
          </p>

          <TiltCard>
            <p className="tabular font-display text-[5.5rem] font-semibold leading-none tracking-tighter">
              {formatWitaTime(now)}
            </p>
            <div className="mt-6 h-px w-full bg-border" />
            <p className="mt-4 max-w-[22rem] text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">{formatWitaLongDate(now)}.</span>{' '}
              {getWitaGreeting(now)} — hari baru dimulai pada 00.00 WITA.
            </p>
          </TiltCard>

          <p className="text-[0.6875rem] text-muted-foreground">Asia/Makassar, UTC+8</p>
        </CursorSpotlight>
      </aside>
    </main>
  )
}