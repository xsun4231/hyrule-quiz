import { View, Text } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Button } from '@open-dy/vibecoding-sdk-taro/ui/button'
import { CustomNavSpace } from '@/components/custom-nav-space'
import { Network } from '@/network'

type QuizQuestion = {
  id: string
  game: string
  q: string
  options: string[]
  answer: number
  explain: string
}

type QuizSet = { date: string; questions: QuizQuestion[] }
type Mode = 'daily' | 'practice'
type Status = 'loading' | 'error' | 'ready'

const LETTERS = ['A', 'B', 'C', 'D']
const CARD_SIZE = 3

function titleFor(score: number) {
  if (score >= 10) return '时之勇者'
  if (score >= 9) return '贤者'
  if (score >= 7) return '海拉鲁骑士'
  if (score >= 4) return '见习骑士'
  return '迷路的旅人'
}

function parseCardPicks(raw?: string) {
  if (!raw) return []
  return Array.from(decodeURIComponent(raw))
    .slice(0, CARD_SIZE)
    .map((c) => Number(c))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 3)
}

function storageKey(date: string) {
  return `hyrule-landing-${date}`
}

function readSaved(date: string): number[] {
  try {
    const raw = Taro.getStorageSync(storageKey(date))
    const list = typeof raw === 'string' && raw ? JSON.parse(raw) : raw
    return Array.isArray(list) ? list.filter((n) => typeof n === 'number') : []
  } catch {
    return []
  }
}

function writeSaved(date: string, picks: number[]) {
  try {
    Taro.setStorageSync(storageKey(date), JSON.stringify(picks))
  } catch {
    return
  }
}

export default function Index() {
  const router = useRouter()
  const cardPicks = useMemo(() => parseCardPicks(router.params?.card), [router.params?.card])
  const paramDate = router.params?.date ? decodeURIComponent(router.params.date) : ''
  const [status, setStatus] = useState<Status>('loading')
  const [mode, setMode] = useState<Mode>('daily')
  const [quiz, setQuiz] = useState<QuizSet | null>(null)
  const [picks, setPicks] = useState<number[]>([])
  const [revealed, setRevealed] = useState(false)
  const [cardScore, setCardScore] = useState<number | null>(null)
  const loadedRef = useRef(false)

  const loadDaily = useCallback(() => {
    setStatus('loading')
    const query = paramDate ? `?date=${encodeURIComponent(paramDate)}` : ''
    return Network.request<{ success: boolean; data: QuizSet }>({ url: `/api/quiz/daily${query}`, method: 'GET' })
      .then((res) => {
        const set = res.data?.data
        if (!res.data?.success || !set?.questions?.length) throw new Error('empty')
        const fromCard = cardPicks.slice(0, Math.min(CARD_SIZE, set.questions.length))
        const saved = readSaved(set.date)
        const start = saved.length >= fromCard.length ? saved : fromCard
        setQuiz(set)
        setMode('daily')
        setPicks(start.slice(0, set.questions.length))
        setRevealed(false)
        setCardScore(
          fromCard.length > 0
            ? fromCard.reduce((sum, p, i) => sum + (p === set.questions[i].answer ? 1 : 0), 0)
            : null,
        )
        if (start === fromCard && fromCard.length > 0) writeSaved(set.date, fromCard)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [cardPicks, paramDate])

  const loadPractice = useCallback(() => {
    setStatus('loading')
    const seed = Math.random().toString(36).slice(2, 10)
    return Network.request<{ success: boolean; data: QuizSet }>({ url: `/api/quiz/practice?seed=${seed}`, method: 'GET' })
      .then((res) => {
        const set = res.data?.data
        if (!res.data?.success || !set?.questions?.length) throw new Error('empty')
        setQuiz(set)
        setMode('practice')
        setPicks([])
        setRevealed(false)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [])

  useDidShow(() => {
    if (loadedRef.current) return
    loadedRef.current = true
    void loadDaily()
  })

  const retry = () => {
    void (mode === 'practice' ? loadPractice() : loadDaily())
  }

  const total = quiz?.questions.length ?? 0
  const finished = quiz != null && picks.length >= total && !revealed
  const currentIndex = revealed ? picks.length - 1 : picks.length
  const question = quiz?.questions[currentIndex]
  const picked = revealed ? picks[picks.length - 1] : undefined
  const score = quiz ? quiz.questions.reduce((sum, q, i) => sum + (picks[i] === q.answer ? 1 : 0), 0) : 0

  const choose = (i: number) => {
    if (!quiz || revealed || !question) return
    const next = [...picks, i]
    setPicks(next)
    setRevealed(true)
    if (mode === 'daily') writeSaved(quiz.date, next)
  }

  const next = () => setRevealed(false)

  return (
    <View className="flex min-h-screen flex-col bg-gradient-to-b from-[#0B2A28] to-[#06181A] px-5 pb-10">
      <CustomNavSpace />
      <View className="mt-2 flex flex-col">
        <Text className="text-2xl font-bold text-white">海拉鲁每日三问</Text>
        <Text className="mt-1 text-sm text-[#E8C66A]">
          {mode === 'practice' ? '随机练习 · 10 题' : `${quiz?.date ?? ''} 今日 10 题`}
        </Text>
      </View>

      {mode === 'daily' && cardScore !== null && quiz ? (
        <View className="mt-4 flex flex-row items-center rounded-xl border border-white/10 bg-white/5 px-4 py-3">
          <Text className="flex-1 text-sm text-white/80">{`卡面成绩 ${cardScore} / ${cardPicks.length}`}</Text>
          <View className="flex flex-row gap-2">
            {cardPicks.map((p, i) => {
              const ok = p === quiz.questions[i]?.answer
              return (
                <View
                  key={`card-${i}`}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10"
                >
                  <Text className={`text-sm font-bold ${ok ? 'text-[#9BE7B4]' : 'text-[#FF8F8F]'}`}>{ok ? '✓' : '✗'}</Text>
                </View>
              )
            })}
          </View>
        </View>
      ) : null}

      {status === 'loading' ? (
        <View className="flex flex-1 items-center justify-center py-20">
          <Text className="text-base text-white/70">正在翻开今天的题目…</Text>
        </View>
      ) : null}

      {status === 'error' ? (
        <View className="flex flex-1 flex-col items-center justify-center py-20">
          <Text className="text-base text-white/70">题目没有加载出来，请检查网络</Text>
          <Button className="mt-4 h-10 rounded-lg bg-[#E8C66A] px-8 text-[#0B2A28]" onClick={retry}>
            重试
          </Button>
        </View>
      ) : null}

      {status === 'ready' && quiz && question && !finished ? (
        <View className="mt-5 flex flex-col">
          <View className="flex flex-row items-center">
            <Text className="flex-1 text-sm font-semibold text-[#E8C66A]">{`第 ${currentIndex + 1} / ${total} 题`}</Text>
            <Text className="rounded bg-[#E8C66A]/20 px-2 py-0.5 text-xs text-white">{question.game}</Text>
          </View>
          <View className="mt-2 h-1 w-full rounded-full bg-white/10">
            <View
              className="h-1 rounded-full bg-[#E8C66A]"
              style={{ width: `${((currentIndex + (revealed ? 1 : 0)) / total) * 100}%` }}
            />
          </View>
          <Text className="mt-5 text-lg font-semibold leading-7 text-white">{question.q}</Text>
          <View className="mt-5 flex flex-col gap-3">
            {question.options.map((label, i) => {
              const isAnswer = revealed && i === question.answer
              const isWrongPick = revealed && i === picked && i !== question.answer
              const tone = isAnswer
                ? 'border-[#9BE7B4] bg-[#9BE7B4]/15'
                : isWrongPick
                  ? 'border-[#FF8F8F] bg-[#FF8F8F]/15'
                  : 'border-white/15 bg-white/5'
              return (
                <View
                  key={`${question.id}-${i}`}
                  className={`flex flex-row items-center rounded-xl border px-4 py-3 ${tone}`}
                  onClick={() => choose(i)}
                >
                  <Text className="mr-3 text-sm font-bold text-[#E8C66A]">{LETTERS[i]}</Text>
                  <Text className={`flex-1 text-base ${isAnswer ? 'text-[#9BE7B4]' : isWrongPick ? 'text-[#FF8F8F]' : 'text-white'}`}>{label}</Text>
                </View>
              )
            })}
          </View>
          {revealed && picked !== undefined ? (
            <View className="mt-4 flex flex-col rounded-xl border border-[#E8C66A]/30 bg-black/30 p-4">
              <Text className={`text-sm font-semibold ${picked === question.answer ? 'text-[#9BE7B4]' : 'text-[#FF8F8F]'}`}>
                {picked === question.answer ? '回答正确' : `回答错误，正确答案是 ${LETTERS[question.answer]}`}
              </Text>
              {question.explain ? <Text className="mt-2 text-sm leading-6 text-white/80">{question.explain}</Text> : null}
              <Button className="mt-4 h-10 self-end rounded-lg bg-[#E8C66A] px-6 font-bold text-[#0B2A28]" onClick={next}>
                {currentIndex >= total - 1 ? '看成绩' : '下一题'}
              </Button>
            </View>
          ) : null}
        </View>
      ) : null}

      {status === 'ready' && quiz && finished ? (
        <View className="mt-5 flex flex-col">
          <View className="flex flex-col items-center rounded-2xl border border-[#E8C66A]/30 bg-white/5 px-4 py-6">
            <Text className="text-sm text-white/70">{mode === 'practice' ? '本组成绩' : '今日成绩'}</Text>
            <Text className="mt-1 text-5xl font-extrabold text-[#E8C66A]">{`${score} / ${total}`}</Text>
            <Text className="mt-2 text-lg font-bold text-white">{titleFor(score)}</Text>
            {mode === 'daily' ? <Text className="mt-1 text-xs text-white/50">明天会有新的 10 题</Text> : null}
          </View>
          <Text className="mt-6 text-base font-semibold text-white">逐题回顾</Text>
          <View className="mt-3 flex flex-col gap-3">
            {quiz.questions.map((q, i) => {
              const ok = picks[i] === q.answer
              return (
                <View key={q.id} className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-4">
                  <View className="flex flex-row items-center">
                    <Text className={`mr-2 text-sm font-bold ${ok ? 'text-[#9BE7B4]' : 'text-[#FF8F8F]'}`}>{ok ? '✓' : '✗'}</Text>
                    <Text className="flex-1 text-xs text-white/50">{`${i + 1}. ${q.game}${i < CARD_SIZE && mode === 'daily' && i < cardPicks.length ? ' · 卡面作答' : ''}`}</Text>
                  </View>
                  <Text className="mt-2 text-sm leading-6 text-white">{q.q}</Text>
                  <Text className="mt-1 text-sm text-[#9BE7B4]">{`正确答案：${q.options[q.answer]}`}</Text>
                  {!ok && picks[i] !== undefined ? (
                    <Text className="mt-1 text-sm text-[#FF8F8F]">{`你的答案：${q.options[picks[i]]}`}</Text>
                  ) : null}
                  {q.explain ? <Text className="mt-2 text-xs leading-5 text-white/60">{q.explain}</Text> : null}
                </View>
              )
            })}
          </View>
          <Button className="mt-6 h-12 w-full rounded-xl bg-[#E8C66A] text-base font-bold text-[#0B2A28]" onClick={() => void loadPractice()}>
            随机练习 10 题
          </Button>
        </View>
      ) : null}
    </View>
  )
}
