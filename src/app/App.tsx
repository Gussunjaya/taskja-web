import { MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'
import { ThemeProvider } from '@/shared/theme/ThemeProvider'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { Toaster } from '@/shared/ui/toaster'
import { router } from './router'

export function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          <Toaster />
          <RouterProvider router={router} />
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  )
}
