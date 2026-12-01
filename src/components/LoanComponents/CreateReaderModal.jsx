import { useState, useEffect, useRef, useCallback, useId } from "react";
import { createPortal } from "react-dom";
import { userService } from "../../api/services/userService";
import {
  X,
  UserPlus,
  AlertCircle,
  CheckCircle,
  Copy,
  Loader2,
} from "lucide-react";
import FieldError from "../BasicUIComponents/FieldError";

export default function CreateReaderModal({
  isOpen,
  initialDni = "",
  onClose,
  onReaderCreated,
}) {
  const [formData, setFormData] = useState({
    dni: "",
    first_name: "",
    last_name: "",
    email: "",
    username: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdReader, setCreatedReader] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");
  const firstInputRef = useRef(null);
  const wasOpenRef = useRef(false);
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const headingId = useId();

  const handleClose = useCallback(() => {
    setCreatedReader(null);
    setCopyStatus("");
    onClose();
  }, [onClose]);

  // Al abrir, inicializar con el DNI buscado
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    setFormData({
      dni: initialDni ? String(initialDni).trim() : "",
      first_name: "",
      last_name: "",
      email: "",
      username: "",
    });
    setFieldErrors({});
    setGeneralError("");
    setCreatedReader(null);
    setCopyStatus("");
    setTimeout(() => {
      firstInputRef.current?.focus();
    }, 50);
  }, [isOpen, initialDni]);

  // Sincronización del estado isOpen con el elemento nativo <dialog>
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  // Escape nativo (evento cancel)
  const handleCancel = (e) => {
    e.preventDefault();
    if (!isSubmitting) handleClose();
  };

  // Light Dismiss (clic afuera sobre el ::backdrop)
  const isOutside = (e) => {
    const r = dialogRef.current?.getBoundingClientRect();
    if (!r) return false;
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const handlePointerDown = (e) => {
    pressedOutsideRef.current = isOutside(e);
  };
  const handlePointerUp = (e) => {
    if (isSubmitting) return;
    if (pressedOutsideRef.current && isOutside(e)) handleClose();
  };

  if (!isOpen) return null;

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(createdReader.temporaryPassword);
      setCopyStatus("Contraseña copiada.");
    } catch {
      setCopyStatus("No se pudo copiar. Selecciona la contraseña para copiarla manualmente.");
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      // Sugerencia automática de nombre de usuario si no lo editó manualmente
      if (name === "first_name" || name === "dni") {
        const cleanName = (name === "first_name" ? value : prev.first_name)
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        const cleanDni = (name === "dni" ? value : prev.dni).trim();
        if (cleanName && cleanDni && (!prev.username || prev.username.startsWith("lector_") || prev.username.includes("_"))) {
          updated.username = `${cleanName}_${cleanDni}`;
        }
      }
      return updated;
    });

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (generalError) setGeneralError("");
  };

  const validate = () => {
    const errors = {};
    const dniNum = Number(formData.dni);
    if (!formData.dni || isNaN(dniNum) || dniNum <= 0) {
      errors.dni = "El DNI debe ser un número entero positivo.";
    }

    if (!formData.first_name.trim()) {
      errors.first_name = "El nombre es obligatorio.";
    }

    if (!formData.last_name.trim()) {
      errors.last_name = "El apellido es obligatorio.";
    }

    if (!formData.email.trim()) {
      errors.email = "El correo electrónico es obligatorio.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Ingrese un correo electrónico con formato válido.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setGeneralError("");

    const payload = {
      dni: Number(formData.dni),
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      email: formData.email.trim().toLowerCase(),
      rol: "USER",
    };

    if (formData.username.trim()) {
      payload.username = formData.username.trim().toLowerCase();
    }

    try {
      const response = await userService.createReader(payload);
      const newReader = response.data;
      const { temporary_password: temporaryPassword, ...reader } = newReader;
      onReaderCreated?.(reader);
      setCreatedReader({ reader, temporaryPassword });
      if (!temporaryPassword) {
        setGeneralError(
          "El lector fue creado, pero el servidor no devolvió una contraseña temporal. No vuelvas a crearlo; contacta al administrador."
        );
      }
    } catch (err) {
      console.error("Error al registrar lector:", err);
      const errorData = err.response?.data;
      if (errorData && typeof errorData === "object") {
        const errors = {};
        let unhandledMsg = "";

        Object.entries(errorData).forEach(([key, val]) => {
          const message = Array.isArray(val) ? val.join(" ") : String(val);
          if (["dni", "first_name", "last_name", "email", "username"].includes(key)) {
            errors[key] = message;
          } else {
            unhandledMsg += `${key}: ${message} `;
          }
        });

        setFieldErrors(errors);
        if (unhandledMsg || Object.keys(errors).length === 0) {
          setGeneralError(unhandledMsg || "Ocurrió un error al registrar el lector en el servidor.");
        }
      } else {
        setGeneralError("No se pudo conectar con el servidor para registrar al lector.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      aria-labelledby={headingId}
      className="p-0 border-0 bg-transparent rounded-sm shadow-2xl max-w-lg w-[calc(100%-2rem)] mx-auto my-auto overflow-hidden animate-fade-in backdrop:bg-black/65 backdrop:backdrop-blur-xs focus:outline-none"
    >
      <div className="bg-surface border border-outline-variant rounded-sm overflow-hidden font-sans">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-surface-container border-b border-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-6 h-6 shrink-0 text-primary" />
            <div>
              <h2 id={headingId} className="text-headline-sm font-serif text-on-surface">
                Alta Rápida de Lector
              </h2>
              <p className="text-xs text-on-surface-variant">
                Registra al usuario en el sistema para asignarle el préstamo físico.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer disabled:opacity-50"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido / Formulario */}
        {createdReader ? (
          <div className="p-6 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-secondary">
              <CheckCircle className="w-5 h-5" />
              <h3 className="font-bold text-sm">Lector creado y seleccionado</h3>
            </div>
            <p className="text-xs text-on-surface-variant">
              Comparte esta contraseña temporal con el lector para que pueda
              iniciar sesión. Podrá cambiarla desde su perfil.
            </p>
            <div className="rounded-sm border border-outline-variant bg-surface-container-low p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Usuario
              </p>
              <p className="mb-3 text-sm font-semibold text-on-surface">
                {createdReader.reader.username}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Contraseña temporal
              </p>
              {createdReader.temporaryPassword ? (
                <div className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 flex-1 select-all break-all rounded bg-surface-container px-2 py-1.5 text-sm text-on-surface">
                    {createdReader.temporaryPassword}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-outline-variant px-2.5 py-2 text-xs font-semibold text-on-surface hover:border-primary"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copiar
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-xs text-error">
                  No se recibió la contraseña. Contacta al administrador antes
                  de cerrar esta ventana.
                </p>
              )}
            </div>
            {copyStatus && (
              <p role="status" className="text-xs text-on-surface-variant">
                {copyStatus}
              </p>
            )}
            {generalError && (
              <div role="alert" className="text-xs text-error">
                {generalError}
              </div>
            )}
            <div className="flex justify-end border-t border-outline-variant/50 pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-sm bg-primary px-5 py-2 text-xs font-semibold uppercase tracking-wider text-on-primary hover:opacity-90 cursor-pointer shadow-sm"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {generalError && (
            <div className="p-3 bg-error/10 border border-error/30 rounded-sm flex items-start gap-2 text-error text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{generalError}</span>
            </div>
          )}

          {/* DNI */}
          <div>
            <label
              htmlFor="reader-dni-input"
              className="block text-xs font-bold uppercase tracking-wider text-on-surface mb-1"
            >
              DNI / Documento <span className="text-error">*</span>
            </label>
            <input
              id="reader-dni-input"
              ref={firstInputRef}
              type="number"
              name="dni"
              value={formData.dni}
              onChange={handleChange}
              placeholder="Ej: 42123456"
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-sm text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary font-sans tabular-nums"
              required
            />
            {fieldErrors.dni && <FieldError error={fieldErrors.dni} />}
          </div>

          {/* Nombre y Apellido */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reader-firstname-input"
                className="block text-xs font-bold uppercase tracking-wider text-on-surface mb-1"
              >
                Nombre <span className="text-error">*</span>
              </label>
              <input
                id="reader-firstname-input"
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="Ej: María"
                className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-sm text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                required
              />
              {fieldErrors.first_name && <FieldError error={fieldErrors.first_name} />}
            </div>

            <div>
              <label
                htmlFor="reader-lastname-input"
                className="block text-xs font-bold uppercase tracking-wider text-on-surface mb-1"
              >
                Apellido <span className="text-error">*</span>
              </label>
              <input
                id="reader-lastname-input"
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                placeholder="Ej: Gonzalez"
                className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-sm text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                required
              />
              {fieldErrors.last_name && <FieldError error={fieldErrors.last_name} />}
            </div>
          </div>

          {/* Correo Electrónico */}
          <div>
            <label
              htmlFor="reader-email-input"
              className="block text-xs font-bold uppercase tracking-wider text-on-surface mb-1"
            >
              Correo Electrónico <span className="text-error">*</span>
            </label>
            <input
              id="reader-email-input"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="ejemplo@correo.com"
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-sm text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
              required
            />
            {fieldErrors.email && <FieldError error={fieldErrors.email} />}
          </div>

          {/* Nombre de Usuario (Opcional con auto-generación) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="reader-username-input"
                className="block text-xs font-bold uppercase tracking-wider text-on-surface"
              >
                Nombre de Usuario
              </label>
              <span className="text-[11px] text-on-surface-variant/70 italic">
                Opcional (se genera automáticamente)
              </span>
            </div>
            <input
              id="reader-username-input"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="lector_42123456"
              className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant rounded-sm text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary font-sans tabular-nums text-xs"
            />
            {fieldErrors.username && <FieldError error={fieldErrors.username} />}
          </div>

          {/* Footer de Acciones */}
          <div className="mt-2 pt-4 border-t border-outline-variant/50 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold uppercase tracking-wider border border-outline-variant text-on-surface hover:bg-surface-container rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              id="btn-submit-create-reader"
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-on-primary font-semibold text-xs uppercase tracking-wider rounded-sm shadow-sm hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Crear y Asignar</span>
                </>
              )}
            </button>
          </div>
        </form>
        )}
      </div>
    </dialog>,
    document.body
  );
}
