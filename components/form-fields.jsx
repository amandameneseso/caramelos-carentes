import { cn } from "@/lib/utils";

// Campos dos formulários do design novo (solicitação de adoção, cadastro de
// pet e Configurações). Cada um mostra o próprio erro embaixo; error é o texto, ou "" / false
// quando está tudo certo.
export const errorClass = "font-semibold text-red-700";
export const fieldClass =
  "border-ink-300 focus-visible:border-ink-900 aria-invalid:border-red-700 block w-full rounded-[10px] border bg-white";
export const legendClass = "text-[17px] font-semibold";

const joinIds = (...ids) => ids.filter(Boolean).join(" ") || undefined;

function FieldLabel({ field, title, optional }) {
  return (
    <label htmlFor={field} className={legendClass}>
      {title}
      {optional && (
        <span className="text-ink-600 font-normal"> (opcional)</span>
      )}
    </label>
  );
}

// Perguntas com todas as opções à vista. options: [{ value, label }].
// Com multiple, dá para marcar várias: value e o valor de onChange são listas,
// na ordem das opções.
export function ChoiceField({
  field,
  title,
  options,
  value,
  onChange,
  error,
  multiple = false,
  columnsClass = "sm:grid-cols-2",
}) {
  const errorId = `${field}-erro`;
  const isChecked = (option) =>
    multiple ? value.includes(option) : value === option;
  const select = (option) => {
    if (!multiple) return onChange(option);
    onChange(
      options
        .map((item) => item.value)
        .filter((item) =>
          item === option ? !isChecked(item) : isChecked(item),
        ),
    );
  };

  return (
    <fieldset
      className="min-w-0"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={`${legendClass} mb-3`}>{title}</legend>
      <div className={cn("grid gap-x-3 gap-y-2", columnsClass)}>
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-13 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-2 leading-snug transition-colors",
              isChecked(option.value)
                ? "border-ink-900 bg-primary-100 font-semibold"
                : "border-ink-300 hover:border-ink-900",
            )}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={field}
              value={option.value}
              checked={isChecked(option.value)}
              onChange={() => select(option.value)}
              className="accent-primary-700 size-5 shrink-0 cursor-pointer"
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className={`${errorClass} mt-1.5`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

// Texto longo, com contador de caracteres.
export function TextAreaField({
  field,
  title,
  hint,
  value,
  onChange,
  maxLength,
  optional = false,
  error,
}) {
  const hintId = `${field}-dica`;
  const errorId = `${field}-erro`;

  return (
    <div>
      <FieldLabel field={field} title={title} optional={optional} />
      {hint && (
        <p id={hintId} className="text-ink-600">
          {hint}
        </p>
      )}
      <textarea
        id={field}
        name={field}
        rows={4}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={joinIds(hint && hintId, error && errorId)}
        aria-invalid={Boolean(error)}
        className={cn(fieldClass, "mt-2.5 px-4 py-3 leading-relaxed")}
      />
      <div className="mt-1.5 flex justify-between gap-4">
        <p id={errorId} className={errorClass}>
          {error}
        </p>
        <p className="text-ink-600 shrink-0 text-[15px]">
          {value.length} de {maxLength}
        </p>
      </div>
    </div>
  );
}

// Campo de uma linha. prefix é um texto fixo dentro do campo ("R$").
// children troca o <input> por outro controle com o mesmo id (cidade).
export function InputField({
  field,
  title,
  hint,
  value,
  onChange,
  optional = false,
  error,
  prefix,
  children,
  ...inputProps
}) {
  const hintId = `${field}-dica`;
  const errorId = `${field}-erro`;

  return (
    <div className="min-w-0">
      <FieldLabel field={field} title={title} optional={optional} />
      {hint && (
        <p id={hintId} className="text-ink-600">
          {hint}
        </p>
      )}
      <div className="relative mt-1.5">
        {prefix && (
          <span
            aria-hidden="true"
            className="text-ink-600 pointer-events-none absolute inset-y-0 left-4 flex items-center"
          >
            {prefix}
          </span>
        )}
        {children ?? (
          <input
            type="text"
            {...inputProps}
            id={field}
            name={field}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            aria-describedby={joinIds(hint && hintId, error && errorId)}
            aria-invalid={Boolean(error)}
            className={cn(fieldClass, "h-13 px-4", prefix && "pl-12")}
          />
        )}
      </div>
      {error && (
        <p id={errorId} className={`${errorClass} mt-1.5`}>
          {error}
        </p>
      )}
    </div>
  );
}

// Leva até o primeiro campo com erro.
export function focusField(form, field) {
  const control = form.elements[field];
  const target = control instanceof RadioNodeList ? control[0] : control;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
}
