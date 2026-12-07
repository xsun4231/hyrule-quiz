import { useCallback, useEffect, useRef, useState } from "react";
import { View, Text } from "@tarojs/components";
import { useLoad, useCardTaro, useReady, useDidShow } from "@tarojs/taro";
import { navigateToMiniProgram } from "@open-dy/vibecoding-sdk-opencard/interest-card/runtime/opencard";
import {
  extractOpenCardLoadData,
  resolveCardData,
  type DailyQuizView,
  type OpenCardLoadData,
} from "@/services/card-data";
import "./index.css";

const miniAppPreloadAppList = [APP_ID].filter((id) => id.length > 0);
const LETTERS = ["A", "B", "C", "D"];

type Status = "loading" | "error" | "ready";
type Phase = "answer" | "correct" | "wrong" | "done";

function storageKey(date: string) {
  return `hyrule-card-${date}`;
}

async function readPicks(taro: openCardTaro, date: string): Promise<number[]> {
  try {
    const res = (await taro.getStorage({ key: storageKey(date) })) as { data?: unknown };
    const raw = typeof res?.data === "string" ? JSON.parse(res.data) : res?.data;
    if (Array.isArray(raw) && raw.every((n) => typeof n === "number")) return raw as number[];
  } catch {
    return [];
  }
  return [];
}

function writePicks(taro: openCardTaro | undefined, date: string, picks: number[]) {
  if (!taro) return;
  try {
    void Promise.resolve(taro.setStorage({ key: storageKey(date), data: JSON.stringify(picks) })).catch(() => undefined);
  } catch {
    return;
  }
}

function commentFor(score: number, total: number) {
  if (score === total) return "全部答对，今天的你是海拉鲁通";
  if (score === total - 1) return "只差一点，剩下的题等你来补";
  if (score > 0) return "海拉鲁还有很多秘密等你发现";
  return "别灰心，后面七题还能扳回来";
}

export default function IndexPage() {
  const taroRef = useRef<openCardTaro>();
  const mountedRef = useRef(true);
  const bootstrappedRef = useRef(false);
  const loadDataRef = useRef<OpenCardLoadData>();
  const miniAppReadyRef = useRef(false);
  const miniAppShownRef = useRef(false);
  const miniAppPreloadAttemptedRef = useRef(false);
  const [status, setStatus] = useState<Status>("loading");
  const [quiz, setQuiz] = useState<DailyQuizView | null>(null);
  const [picks, setPicks] = useState<number[]>([]);
  const [phase, setPhase] = useState<Phase>("answer");

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const tryPreloadMiniApps = () => {
    if (miniAppPreloadAttemptedRef.current || !miniAppReadyRef.current || !miniAppShownRef.current) return;
    const taro = taroRef.current;
    if (!taro) return;
    miniAppPreloadAttemptedRef.current = true;
    if (miniAppPreloadAppList.length === 0) return;
    if (typeof taro?.preloadMiniApp !== "function") return;
    try {
      void Promise.resolve(taro.preloadMiniApp({ appList: miniAppPreloadAppList })).catch(() => undefined);
    } catch {
      return;
    }
  };

  const bootstrapCardData = useCallback(async () => {
    const taro = taroRef.current;
    if (!taro) return;
    const data = await resolveCardData(taro, loadDataRef.current);
    const view = data?.views?.quiz;
    if (!view || !Array.isArray(view.questions) || view.questions.length === 0) {
      if (mountedRef.current) setStatus("error");
      return;
    }
    const saved = (await readPicks(taro, view.date)).slice(0, view.questions.length);
    if (!mountedRef.current) return;
    setQuiz(view);
    setPicks(saved);
    setPhase(saved.length >= view.questions.length ? "done" : "answer");
    setStatus("ready");
  }, []);

  const tryBootstrapCardData = useCallback(() => {
    if (bootstrappedRef.current || !taroRef.current) return;
    bootstrappedRef.current = true;
    void bootstrapCardData();
  }, [bootstrapCardData]);

  useLoad((...args: unknown[]) => {
    const query = args[0] as Record<string, unknown> | undefined;
    const data = args[1] as OpenCardLoadData | undefined;
    loadDataRef.current = extractOpenCardLoadData(query, data);
    tryBootstrapCardData();
  });

  useCardTaro((taro) => {
    taroRef.current = taro;
    tryBootstrapCardData();
    tryPreloadMiniApps();
  });

  useReady(() => {
    miniAppReadyRef.current = true;
    tryPreloadMiniApps();
  });

  useDidShow(() => {
    miniAppShownRef.current = true;
    tryPreloadMiniApps();
  });

  const total = quiz?.questions.length ?? 0;
  const index = Math.min(picks.length, Math.max(total - 1, 0));
  const answering = phase === "correct" || phase === "wrong";
  const currentIndex = answering ? picks.length - 1 : index;
  const question = quiz?.questions[currentIndex];
  const picked = answering ? picks[picks.length - 1] : undefined;

  const advance = useCallback(() => {
    setPhase(picks.length >= total ? "done" : "answer");
  }, [picks.length, total]);

  useEffect(() => {
    if (phase !== "correct") return;
    const timer = setTimeout(advance, 400);
    return () => clearTimeout(timer);
  }, [phase, advance]);

  const choose = (optionIndex: number) => {
    if (!quiz || !question || phase !== "answer") return;
    const next = [...picks, optionIndex];
    setPicks(next);
    writePicks(taroRef.current, quiz.date, next);
    setPhase(optionIndex === question.answer ? "correct" : "wrong");
  };

  const retry = () => {
    setStatus("loading");
    bootstrappedRef.current = false;
    tryBootstrapCardData();
  };

  const openLanding = () => {
    const taro = taroRef.current;
    if (!taro || !quiz) return;
    const path = `pages/index/index?date=${encodeURIComponent(quiz.date)}&card=${encodeURIComponent(picks.join(""))}`;
    void navigateToMiniProgram(taro, { path }).catch(() => undefined);
  };

  const ready = status === "ready" && quiz != null;
  const done = ready && phase === "done";
  const score = quiz ? quiz.questions.reduce((sum, q, i) => sum + (picks[i] === q.answer ? 1 : 0), 0) : 0;
  const longQuestion = question ? Array.from(question.q).length > 30 : false;
  const isLast = currentIndex >= total - 1;

  let header: JSX.Element | null = null;
  let bodyClass = "widget-body widget-adaptive";
  let content: JSX.Element;

  if (!ready || !quiz) {
    content = (
      <>
        <Text className="widget-state-message">
          {status === "error" ? "题目没有加载出来" : "正在翻开今天的题目～"}
        </Text>
        {status === "error" ? (
          <View className="state-retry" onClick={retry}>
            <Text className="state-retry-text">重试</Text>
          </View>
        ) : null}
      </>
    );
  } else if (done) {
    header = (
      <View className="widget-header">
        <View className="quiz-meta">
          <Text className="quiz-step">今日成绩</Text>
          <Text className="quiz-date">{quiz.date}</Text>
        </View>
      </View>
    );
    bodyClass = "widget-body result-body";
    content = (
      <View className="result-group">
        <Text className="result-score">{`${score} / ${total}`}</Text>
        <Text className="result-comment">{commentFor(score, total)}</Text>
        <View className="result-marks">
          {quiz.questions.map((q, i) => {
            const ok = picks[i] === q.answer;
            return (
              <View key={q.id} className={`result-mark ${ok ? "is-right" : "is-wrong"}`}>
                <Text className="result-mark-text">{ok ? "✓" : "✗"}</Text>
              </View>
            );
          })}
        </View>
        <View className="gold-cta" onClick={openLanding}>
          <Text className="gold-cta-text">{`继续挑战剩余 ${quiz.total - total} 题`}</Text>
        </View>
      </View>
    );
  } else if (question) {
    header = (
      <View className="widget-header">
        <View className="quiz-meta">
          <Text className="quiz-step">{`第 ${currentIndex + 1} / ${total} 问`}</Text>
          <Text className="quiz-tag">{question.game}</Text>
        </View>
      </View>
    );
    bodyClass = "widget-body quiz-body";
    content = (
      <>
        <View className="question-stage">
          <Text className={`question-title ${longQuestion ? "is-long" : ""}`}>{question.q}</Text>
        </View>
        {phase === "wrong" && picked !== undefined ? (
          <View className="analysis">
            <Text className="analysis-line is-wrong">{`你的答案：${LETTERS[picked]}. ${question.options[picked]}`}</Text>
            <Text className="analysis-line is-right">{`正确答案：${LETTERS[question.answer]}. ${question.options[question.answer]}`}</Text>
            {question.explain ? <Text className="analysis-text">{question.explain}</Text> : null}
            <View className="analysis-next" onClick={advance}>
              <Text className="analysis-next-text">{isLast ? "看成绩" : "下一题"}</Text>
            </View>
          </View>
        ) : (
          <View className="option-list">
            {question.options.map((label, i) => {
              const isPicked = phase === "correct" && picked === i;
              return (
                <View
                  key={`${question.id}-${i}`}
                  className={`option ${isPicked ? "is-correct" : ""}`}
                  onClick={() => choose(i)}
                >
                  <Text className="option-mark">{LETTERS[i]}</Text>
                  <Text className="option-label">{label}</Text>
                </View>
              );
            })}
          </View>
        )}
      </>
    );
  } else {
    content = <Text className="widget-state-message">今天的题目已经答完了</Text>;
  }

  return (
    <View className="widget-root">
      {header}
      <View className={bodyClass} __lynx_timing_flag="__lynx_timing_actual_fmp">
        {content}
      </View>
    </View>
  );
}
