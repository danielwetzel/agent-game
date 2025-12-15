import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ChevronLeft, ChevronRight, Eye, Target, Trophy, X, Sparkles, Users, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface GameIntroCarouselProps {
  onClose: () => void
}

const INTRO_SLIDES = [
  {
    icon: Sparkles,
    iconColor: 'text-purple-400',
    bgGradient: 'from-purple-500/20 to-pink-500/20',
    title: 'Welcome to Secret Agent!',
    subtitle: 'The ultimate party game of deception',
    description: 'Everyone gets a secret task to perform. Complete it on as many people as possible without getting caught!',
    illustration: (
      <div className="flex justify-center gap-4 my-6">
        {['🎯', '🕵️', '🎭', '✨'].map((emoji, i) => (
          <div
            key={i}
            className="w-14 h-14 rounded-full flex items-center justify-center text-3xl bg-purple-500/20 border border-purple-500/30"
          >
            {emoji}
          </div>
        ))}
      </div>
    )
  },
  {
    icon: Target,
    iconColor: 'text-green-400',
    bgGradient: 'from-green-500/20 to-emerald-500/20',
    title: 'Get Your Secret Task',
    subtitle: 'Everyone receives a unique mission',
    description: 'Each player gets a secret task like "Get someone to high-five you" or "Get someone to explain something to you". Your goal: complete it on as many players as possible!',
    illustration: (
      <div className="flex flex-col items-center gap-4 my-6">
        <div className="px-6 py-4 rounded-lg bg-green-500/20 border-2 border-green-500/30 max-w-xs">
          <div className="text-xs text-green-400 mb-1">🎯 YOUR TASK</div>
          <span className="text-sm font-bold text-green-300">
            "Get someone to high-five you"
          </span>
        </div>
        <div className="flex gap-2 items-center">
          <span className="text-2xl">🦊</span>
          <span className="text-xl">🤝</span>
          <span className="text-2xl">🐙</span>
          <span className="text-xl">🤝</span>
          <span className="text-2xl">🦁</span>
        </div>
      </div>
    )
  },
  {
    icon: Users,
    iconColor: 'text-pink-400',
    bgGradient: 'from-pink-500/20 to-rose-500/20',
    title: 'Solo or Team Mode',
    subtitle: 'Play alone or with a partner',
    description: 'In Solo mode, everyone has a different task. In Paired mode, two players share the same task and work together!',
    illustration: (
      <div className="flex justify-center gap-6 my-6">
        <div className="flex flex-col items-center gap-2">
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-3xl bg-blue-500/20 border border-blue-500/30">
            🦊
          </div>
          <span className="text-xs text-blue-400">Solo Task</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-1">
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl bg-pink-500/20 border border-pink-500/30">
              🐙
            </div>
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl bg-pink-500/20 border border-pink-500/30">
              🦁
            </div>
          </div>
          <span className="text-xs text-pink-400">Team Task</span>
        </div>
      </div>
    )
  },
  {
    icon: Eye,
    iconColor: 'text-orange-400',
    bgGradient: 'from-orange-500/20 to-yellow-500/20',
    title: 'Go Perform Your Task!',
    subtitle: 'Close your browser and mingle',
    description: 'Leave the game screen and naturally interact with other players. Try to complete your task on as many people as possible without being obvious!',
    illustration: (
      <div className="flex flex-col items-center gap-4 my-6">
        <div className="text-4xl">📱➡️🚪</div>
        <div className="flex items-center gap-3">
          <span className="text-2xl">🦊</span>
          <div className="px-4 py-2 rounded-full bg-muted/30 border">
            <span className="text-sm">"Hey, can you show me..."</span>
          </div>
          <span className="text-2xl">🐙</span>
        </div>
        <div className="text-xs text-orange-400">✓ Task completed!</div>
      </div>
    )
  },
  {
    icon: CheckCircle,
    iconColor: 'text-cyan-400',
    bgGradient: 'from-cyan-500/20 to-blue-500/20',
    title: 'Return & Report',
    subtitle: 'Come back and select who you tricked',
    description: 'When everyone is ready, return to the game. Select all the players you successfully completed your task on. Be honest!',
    illustration: (
      <div className="flex flex-col items-center gap-4 my-6">
        <div className="grid grid-cols-3 gap-2">
          {['🦊', '🐙', '🦁'].map((emoji, i) => (
            <div
              key={i}
              className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center text-2xl border-2",
                i < 2
                  ? "bg-purple-500/20 border-purple-500"
                  : "bg-muted/10 border-muted/30"
              )}
            >
              {emoji}
              {i < 2 && (
                <div className="absolute -top-1 -right-1">
                  <CheckCircle className="h-4 w-4 text-purple-400" />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="text-sm text-cyan-400">Selected: 2 players</div>
      </div>
    )
  },
  {
    icon: Trophy,
    iconColor: 'text-yellow-400',
    bgGradient: 'from-yellow-500/20 to-amber-500/20',
    title: 'The Grand Reveal!',
    subtitle: 'See who was the most deceptive',
    description: 'The host reveals each player\'s task and who they tricked, from least to most successful. The player who tricked the most people wins!',
    illustration: (
      <div className="flex flex-col items-center gap-4 my-6">
        <div className="relative">
          <Trophy className="w-16 h-16 text-yellow-400" />
          <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-xl">
            🦊
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="text-3xl font-bold text-yellow-400">5</div>
          <div className="text-xs text-yellow-400">Most Deceptive!</div>
        </div>
      </div>
    )
  }
]

export function GameIntroCarousel({ onClose }: GameIntroCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState(0)

  const goToSlide = (index: number) => {
    setCurrentSlide(Math.max(0, Math.min(index, INTRO_SLIDES.length - 1)))
  }

  const slide = INTRO_SLIDES[currentSlide]
  const Icon = slide.icon
  const isFirstSlide = currentSlide === 0
  const isLastSlide = currentSlide === INTRO_SLIDES.length - 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <Card className={cn(
        "w-full max-w-lg game-card relative overflow-hidden",
        "bg-gradient-to-br",
        slide.bgGradient
      )}>
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 transition-colors z-10"
        >
          <X className="h-5 w-5" />
        </button>

        <CardContent className="pt-8 pb-6">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div className={cn(
              "w-16 h-16 rounded-2xl flex items-center justify-center",
              "bg-gradient-to-br from-white/10 to-white/5",
              "border border-white/20"
            )}>
              <Icon className={cn("w-8 h-8", slide.iconColor)} />
            </div>
          </div>

          {/* Content */}
          <div className="text-center animate-fade-in" key={currentSlide}>
            <h2 className="text-2xl font-bold mb-1">{slide.title}</h2>
            <p className={cn("text-sm mb-4", slide.iconColor)}>{slide.subtitle}</p>

            {/* Illustration */}
            {slide.illustration}

            <p className="text-muted-foreground text-sm leading-relaxed">
              {slide.description}
            </p>
          </div>

          {/* Navigation */}
          <div className="mt-8 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => goToSlide(currentSlide - 1)}
              disabled={isFirstSlide}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>

            {/* Dots */}
            <div className="flex gap-2">
              {INTRO_SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goToSlide(i)}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all",
                    i === currentSlide
                      ? "bg-gradient-to-r from-purple-500 to-pink-500 w-6"
                      : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  )}
                />
              ))}
            </div>

            {isLastSlide ? (
              <Button
                onClick={onClose}
                size="sm"
                className="gap-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                Let's Play!
                <Sparkles className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToSlide(currentSlide + 1)}
                className="gap-1"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
