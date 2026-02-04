type QuestionCardProps = {
  questionId: string
  stemJSON: any
  options: { id: string; text: string }[]
  correctAnswerId?: string // если проверка синхронная локально
  explanation?: React.ReactNode
  isDemo?: boolean
  checkApi?: (args: { questionId: string; answerId: string; signal: AbortSignal }) => Promise<{ isCorrect: boolean }>
}

function QuestionCard(props: QuestionCardProps) {
  // State
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null)
  const [isChecked, setIsChecked] = useState(false)
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [renderError, setRenderError] = useState<Error | null>(null)
  const [version, setVersion] = useState(0) // защита от гонок
  const hasExplanation = !!props.explanation
  const isDemo = !!props.isDemo

  // Derived
  const disableOptions = isChecked || isSubmitting
  const disableCheck = !selectedAnswerId || isSubmitting
  const showExplanation = isChecked && hasExplanation && !isDemo

  // Abort контроллер для async check
  const abortRef = useRef<AbortController | null>(null)

  // Сброс при смене questionId
  useEffect(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setSelectedAnswerId(null)
    setIsChecked(false)
    setIsCorrect(null)
    setIsSubmitting(false)
    setRenderError(null)
    setVersion(v => v + 1)
  }, [props.questionId])

  // Выбор ответа
  const onSelectAnswer = (answerId: string) => {
    if (isChecked || isSubmitting) return
    setSelectedAnswerId(answerId)
  }

  // Check: синхронный (локально по correctAnswerId)
  const checkSync = () => {
    const correct = props.correctAnswerId === selectedAnswerId
    setIsChecked(true)
    setIsCorrect(correct)
    setIsSubmitting(false)
  }

  // Check: асинхронный (через API)
  const checkAsync = async (snapshotVersion: number) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      const res = await props.checkApi!({
        questionId: props.questionId,
        answerId: selectedAnswerId!,
        signal: ctrl.signal,
      })
      // игнор устаревших/отменённых результатов
      if (ctrl.signal.aborted || snapshotVersion !== version) return
      setIsChecked(true)
      setIsCorrect(res.isCorrect)
    } catch (e) {
      if (ctrl.signal.aborted || snapshotVersion !== version) return
      // мягкая ошибка, оставляем возможность повторить
      // toast.warn("Не удалось проверить ответ. Попробуйте ещё раз")
    } finally {
      if (snapshotVersion === version) setIsSubmitting(false)
    }
  }

  // Обработчик Check
  const onCheck = () => {
    if (disableCheck) return
    setIsSubmitting(true)
    const snapshotVersion = version
    if (props.checkApi) {
      checkAsync(snapshotVersion)
    } else {
      // синхронный путь
      checkSync()
    }
  }

  return (
    <div className="QuestionCard">
      <QuestionStem
        json={props.stemJSON}
        onError={(err) => setRenderError(err as Error)}
      />
      {renderError && (
        <ErrorBanner text="Проблема с отображением формул. Показан упрощённый вид." />
      )}

      <AnswerOptions
        options={props.options}
        selectedId={selectedAnswerId}
        disabled={disableOptions}
        onSelect={onSelectAnswer}
      />

      <ActionBar
        status={
          isChecked ? (isCorrect ? "correct" : "incorrect") : "idle"
        }
        checkDisabled={disableCheck}
        checkLoading={isSubmitting}
        onCheck={onCheck}
      />

      {showExplanation && (
        <Explanation>{props.explanation}</Explanation>
      )}

      {!showExplanation && isDemo && isChecked && hasExplanation && (
        <ExplanationBlurred
          message="Объяснение доступно в полной версии"
          ctaText="Оформить доступ"
          onCtaClick={() => {/* переход на оплату */}}
        />
      )}
    </div>
  )
}

/* Дочерние компоненты — схематично */

function QuestionStem({ json, onError }: { json: any; onError: (e: Error) => void }) {
  // TipTapRenderer + KaTeX, try/catch вокруг рендера, onError(e)
  return <div>{/* render TipTap JSON */}</div>
}

function AnswerOptions({
  options,
  selectedId,
  disabled,
  onSelect,
}: {
  options: { id: string; text: string }[]
  selectedId: string | null
  disabled: boolean
  onSelect: (id: string) => void
}) {
  return (
    <div>
      {options.map(o => (
        <button
          key={o.id}
          disabled={disabled}
          aria-pressed={selectedId === o.id}
          onClick={() => onSelect(o.id)}
        >
          {o.text}
        </button>
      ))}
    </div>
  )
}

function ActionBar(props: {
  status: "idle" | "correct" | "incorrect"
  checkDisabled: boolean
  checkLoading: boolean
  onCheck: () => void
}) {
  return (
    <div>
      <button disabled={props.checkDisabled} onClick={props.onCheck}>
        {props.checkLoading ? "Checking..." : "Check"}
      </button>
      {props.status !== "idle" && <span>{props.status}</span>}
    </div>
  )
}

function Explanation({ children }: { children: React.ReactNode }) {
  return <div className="explanation">{children}</div>
}

function ExplanationBlurred({
  message,
  ctaText,
  onCtaClick,
}: {
  message: string
  ctaText: string
  onCtaClick: () => void
}) {
  return (
    <div className="explanation blurred">
      <div className="overlay">
        <p>{message}</p>
        <button onClick={onCtaClick}>{ctaText}</button>
      </div>
    </div>
  )
}

function ErrorBanner({ text }: { text: string }) {
  return <div role="alert">{text}</div>
}