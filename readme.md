# Часть 1
## QuestionCard
- QuestionStem (TipTapRenderer + KaTeX)
- AnswerOptions (single-select)
- ActionBar (Check/Next, статус)
- Explanation (conditional)
- ErrorBanner/Toast (non-blocking ошибки рендера/проверки)

## Состояния:

### Локально в QuestionCard:
- selectedAnswerId
- isChecked
- isCorrect
- isSubmitting
- hasExplanation (из пропов)
- questionVersion (инкремент на каждый questionId)
- renderError (KaTeX/TipTap)

### Глобально (store/route):
- questionId, stem JSON, options, correctAnswerId/explanation (data props)
- режим demo (feature flag/user entitlements)
- прогресс/результаты теста (агрегация — вне карточки)

## Ответы на вопросы:

- Где хранится selectedAnswer: локально в QuestionCard, ключуется текущим questionId.
- Где хранится isChecked: локально в QuestionCard.
- Что сбрасывается при смене questionId:
- selectedAnswerId = null
- isChecked = false
- isCorrect = null
- isSubmitting = false
- renderError = null
- questionVersion++ (или сохранение нового id), пересчет hasExplanation
- Что будет, если пользователь кликает очень быстро:
- Опции: учитывается последнее нажатие до Check; после Check — disabled.
- Кнопка Check: защищена isSubmitting + disable, дебаунс по onClick.
- Если Check асинхронный: AbortController/ignore по questionVersion; поздние ответы игнорируются.
- Быстрый переход между вопросами: отмена запросов старой версии, UI не «мигает» статусами прошлого вопроса.


# Часть 3

Отсутствует explanation:
- Не рендерить блок Explanation.
- После Check показать только статус правильности.
В stem только формулы:
- Рендер через TipTap+KaTeX; обеспечить доступность (aria-label/скрытый текст).
В stem очень длинный текст:
- Контейнер с max-height и «Показать больше/Свернуть».
- Автоскролл к статусу после Check (не навязчивый).
KaTeX упал с ошибкой:
- Фолбэк: текст формулы как plaintext/inline-code.
- Показать ненавязчивый тост/баннер; остальной UI работает.
Пользователь меняет ответ после check:
- Рекомендация: блокировать изменение опций после Check (учебный сценарий).
- Альтернатива (если требуется): при смене ответа сбросить isChecked=false, isCorrect=null, скрыть explanation, снова требовать Check.
Пользователь в demo режиме:
- После Check explanation скрыт/заблюрен.
- Текст: «Объяснение доступно в полной версии».
- CTA: «Оформить доступ»/«Оплатить» (в том же блоке), не блокировать выбор и Check.