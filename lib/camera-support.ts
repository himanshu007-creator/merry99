"use client";

/**
 * Why the camera might not be available, and what to tell the person.
 *
 * Safari is the reason this file exists. It fails in several different ways
 * that all look identical from the outside — nothing happens — and the
 * browser shows no prompt at all in most of them.
 */

export type CameraSupport = "ok" | "insecure" | "in-app-browser" | "unsupported";

/** Webviews that expose no mediaDevices at all, so getUserMedia cannot run. */
const IN_APP = /(FBAN|FBAV|FB_IAB|Instagram|LinkedInApp|Line\/|Twitter|Snapchat|Pinterest|MicroMessenger)/i;

export function cameraSupport(): CameraSupport {
  if (typeof window === "undefined" || typeof navigator === "undefined") return "unsupported";
  // getUserMedia is gated on a secure context everywhere.
  if (!window.isSecureContext) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) {
    // iOS webviews inside apps simply do not have the API. Opening the same
    // link in Safari works, so say that rather than "no camera found".
    return IN_APP.test(navigator.userAgent) ? "in-app-browser" : "unsupported";
  }
  return "ok";
}

/** Where this browser hides the per-site camera switch, once it is denied. */
export function howToReenable(): string {
  if (typeof navigator === "undefined") return "Check your browser's site settings for this page.";
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua);

  if (iOS && safari) {
    return "Tap the ⒶA button on the left of the address bar, choose Website Settings, then set Camera to Allow and reload.";
  }
  if (safari) {
    return "In the menu bar choose Safari → Settings for merry99.vercel.app…, set Camera to Allow, then reload.";
  }
  return "Click the camera icon at the right of the address bar, choose Allow, then reload.";
}

/** Turn a getUserMedia rejection into something worth reading. */
export function describeCameraError(err: unknown): string {
  const name = (err as Error)?.name;
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return `Camera access was blocked. ${howToReenable()} Or just upload a photo instead — it gives the same result.`;
    case "NotFoundError":
    case "OverconstrainedError":
      return "No camera found on this device. Upload a photo instead — it works exactly the same.";
    case "NotReadableError":
      return "Another app is already using the camera. Close it and try again, or upload a photo instead.";
    default:
      return "The camera could not be started. Upload a photo instead — it works exactly the same.";
  }
}

/** The copy for a device that cannot do camera at all. */
export function describeUnsupported(support: CameraSupport): string {
  switch (support) {
    case "in-app-browser":
      return "This in-app browser blocks camera access. Open merry99.vercel.app in Safari or Chrome, or upload a photo instead.";
    case "insecure":
      return "Camera access needs a secure (https) connection. Upload a photo instead.";
    default:
      return "This browser does not support camera capture. Upload a photo instead — it works exactly the same.";
  }
}
