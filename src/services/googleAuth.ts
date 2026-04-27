import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
  statusCodes
} from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

import { deleteSecureItem, getSecureItem, setSecureItem } from "./secureStorage";

const GOOGLE_AUTH_STATE_KEY = "google-auth-state";
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file"
];
const ANDROID_PACKAGE_NAME = "com.yt02.financialapp";

let googleSigninConfigured = false;

export type GoogleAuthState = {
  accessToken: string;
  idToken?: string | null;
  userEmail: string;
  userName?: string | null;
  userPhoto?: string | null;
  scopes: string[];
  issuedAt: number;
};

export type GoogleConnectResult =
  | {
      type: "success";
      authState: GoogleAuthState;
    }
  | {
      type: "cancelled";
    };

function isNativeGoogleSignInSupported() {
  return Platform.OS === "android" || Platform.OS === "ios";
}

function ensureGoogleSigninConfigured() {
  if (googleSigninConfigured || !isNativeGoogleSignInSupported()) {
    return;
  }

  GoogleSignin.configure({
    webClientId: getGoogleOauthClientId() || undefined,
    scopes: GOOGLE_SCOPES,
    offlineAccess: false
  });

  googleSigninConfigured = true;
}

function createGoogleAuthState(params: {
  accessToken: string;
  idToken: string | null;
  userEmail: string;
  userName: string | null;
  userPhoto: string | null;
  scopes: string[];
}): GoogleAuthState {
  return {
    accessToken: params.accessToken,
    idToken: params.idToken,
    userEmail: params.userEmail,
    userName: params.userName,
    userPhoto: params.userPhoto,
    scopes: params.scopes,
    issuedAt: Date.now()
  };
}

export function getGoogleOauthClientId() {
  return process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID ?? "";
}

export function getGoogleAuthSetupSummary() {
  return {
    configured: Boolean(getGoogleOauthClientId()),
    clientId: getGoogleOauthClientId(),
    scopes: GOOGLE_SCOPES,
    requiresDevelopmentBuild: true,
    supportsNativeGoogleSignIn: isNativeGoogleSignInSupported(),
    packageName: ANDROID_PACKAGE_NAME,
    envVarName: "EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID",
    setupChecklist: [
      "Google Cloud needs a Web OAuth client whose ID is stored in EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID.",
      `Google Cloud also needs an Android OAuth client for package ${ANDROID_PACKAGE_NAME}.`,
      "That Android OAuth client must include the SHA-1 fingerprint of the development build installed on your phone.",
      "After adding @react-native-google-signin/google-signin, rebuild and reinstall the Android development build before testing sign-in."
    ]
  };
}

export async function saveGoogleAuthState(authState: GoogleAuthState) {
  await setSecureItem(GOOGLE_AUTH_STATE_KEY, JSON.stringify(authState));
}

export async function getSavedGoogleAuthState(): Promise<GoogleAuthState | null> {
  const raw = await getSecureItem(GOOGLE_AUTH_STATE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as GoogleAuthState;
  } catch {
    return null;
  }
}

export async function clearGoogleAuthState() {
  await deleteSecureItem(GOOGLE_AUTH_STATE_KEY);
}

export async function restoreGoogleAuthState(): Promise<GoogleAuthState | null> {
  const savedState = await getSavedGoogleAuthState();

  if (!isNativeGoogleSignInSupported() || !getGoogleOauthClientId()) {
    return savedState;
  }

  ensureGoogleSigninConfigured();

  if (!GoogleSignin.hasPreviousSignIn()) {
    await clearGoogleAuthState();
    return null;
  }

  try {
    const response = await GoogleSignin.signInSilently();
    if (isNoSavedCredentialFoundResponse(response)) {
      await clearGoogleAuthState();
      return null;
    }

    if (!isSuccessResponse(response)) {
      return savedState;
    }

    const tokens = await GoogleSignin.getTokens();
    const authState = createGoogleAuthState({
      accessToken: tokens.accessToken,
      idToken: tokens.idToken,
      userEmail: response.data.user.email,
      userName: response.data.user.name,
      userPhoto: response.data.user.photo,
      scopes: response.data.scopes
    });

    await saveGoogleAuthState(authState);
    return authState;
  } catch {
    return savedState;
  }
}

export async function connectGoogleAccount(): Promise<GoogleConnectResult> {
  ensureGoogleSigninConfigured();

  await GoogleSignin.hasPlayServices({
    showPlayServicesUpdateDialog: true
  });

  const response = await GoogleSignin.signIn();
  if (isCancelledResponse(response)) {
    return { type: "cancelled" };
  }

  if (!isSuccessResponse(response)) {
    throw new Error("Google sign-in did not return account details.");
  }

  const tokens = await GoogleSignin.getTokens();
  const authState = createGoogleAuthState({
    accessToken: tokens.accessToken,
    idToken: tokens.idToken,
    userEmail: response.data.user.email,
    userName: response.data.user.name,
    userPhoto: response.data.user.photo,
    scopes: response.data.scopes
  });

  await saveGoogleAuthState(authState);

  return {
    type: "success",
    authState
  };
}

export async function disconnectGoogleAccount() {
  if (isNativeGoogleSignInSupported()) {
    try {
      ensureGoogleSigninConfigured();
      await GoogleSignin.revokeAccess();
      await GoogleSignin.signOut();
    } catch {
      // Clearing local session is still useful even when Google revocation fails.
    }
  }

  await clearGoogleAuthState();
}

export function getGoogleAuthErrorMessage(error: unknown) {
  if (isErrorWithCode(error)) {
    switch (error.code) {
      case statusCodes.SIGN_IN_CANCELLED:
        return "Google sign-in was cancelled.";
      case statusCodes.IN_PROGRESS:
        return "Google sign-in is already in progress.";
      case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
        return "Google Play Services is missing or out of date on this Android device.";
      case statusCodes.SIGN_IN_REQUIRED:
        return "No Google account session was available. Try connecting again.";
      case "NATIVE_MODULE_NOT_FOUND":
        return "This build does not include native Google Sign-In yet. Rebuild and reinstall the development build.";
      default:
        return error.message || "Google sign-in failed.";
    }
  }

  if (error instanceof Error) {
    if (
      error.message.includes("RNGoogleSignin") ||
      error.message.includes("TurboModuleRegistry") ||
      error.message.includes("Native module")
    ) {
      return "This build does not include native Google Sign-In yet. Rebuild and reinstall the development build.";
    }

    return error.message;
  }

  return "Google sign-in failed.";
}
