import { useCallback, useEffect, useRef, useState } from "react";

const canUseCamera = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

const errorMessage = (error) => {
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError")
    return "Caméra refusée : la navigation à la main reste désactivée.";
  if (error?.name === "NotFoundError") return "Aucune caméra trouvée.";
  return "Navigation à la main indisponible sur cet appareil.";
};

/** Opt-in hand navigation. MediaPipe is only downloaded the first time it is switched on. */
export default function useHandControl(onStep) {
  const [status, setStatus] = useState("off"); // off | loading | on
  const [note, setNote] = useState("");
  const controller = useRef(null);
  const latestStep = useRef(onStep);
  latestStep.current = onStep;

  const toggle = useCallback(async () => {
    if (controller.current) {
      controller.current.stop();
      controller.current = null;
      setStatus("off");
      return;
    }
    setStatus("loading");
    setNote("");
    try {
      const { startHandControl } = await import("./gesture.js");
      controller.current = await startHandControl({
        onStep: (slides) => latestStep.current(slides),
        onEnd: () => {
          controller.current = null;
          setStatus("off");
        },
      });
      setStatus("on");
    } catch (error) {
      controller.current = null;
      setStatus("off");
      setNote(errorMessage(error));
    }
  }, []);

  // The camera is released as soon as the visitor leaves the experience.
  useEffect(() => () => controller.current?.stop(), []);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), 5000);
    return () => clearTimeout(timer);
  }, [note]);

  return { supported: canUseCamera, status, note, toggle };
}
