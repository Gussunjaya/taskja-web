import { MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'
import { ThemeProvider } from '@/shared/theme/ThemeProvider'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { Toaster } from '@/shared/ui/toaster'
import { AuthProvider } from './AuthProvider'
import { router } from './router'
import { IntroOverlay } from '@/components/motion/IntroOverlay'
import { useAuth } from '@/features/auth/use-auth'
import React from 'react'

function AppContent() {
  const { status } = useAuth()
  const [introDone, setIntroDone] = React.useState(false)

  return (
    <>
      <IntroOverlay onComplete={() => setIntroDone(true)} />
      {status !== 'loading' && introDone && <RouterProvider router={router} />}
    </>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <Toaster />
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  )
}