import { Platform } from "react-native";
import * as AuthSession from "expo-auth-session";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_AUTH_STATE_KEY = "google-auth-state";
const GOOGLE_DISCOVERY = {
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",
  tokenEndpoint: "https://oauth2.googleapis.com/token",
  revocationEndpoint: "https://oauth2.googleapis.com/revoke"
};
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file"
];

type GoogleAuthState = {
  accessToken: string;
  tokenType?: string;
  scope?: string;
  refreshToken?: string;
  expiresIn?: number;
  issuedAt: number;
};

function getGoogleOauthClientId() {
  return process.env.EXPO_PUBLIC_GOOGLE_OAUTH_CLIENT_ID ?? "";
}

function getGoogleRedirectUri() {
  return AuthSession.makeRedirectUri({
    scheme: "financialapp",
    path: "oauth"
  });
}

export function getGoogleAuthSetupSummary() {
  return {
    configured: Boolean(getGoogleOauthClientId()),
    clientId: getGoogleOauthClientId(),
    redirectUri: getGoogleRedirectUri(),
    scopes: GOOGLE_SCOPES,
    requiresDevelopmentBuild: true
  };
}

export function getGoogleDiscoveryDocument() {
  return GOOGLE_DISCOVERY;
}

export function getGoogleAuthRequestConfig() {
  return {
    clientId: getGoogleOauthClientId(),
    scopes: GOOGLE_SCOPES,
    redirectUri: getGoogleRedirectUri(),
    usePKCE: true
  };
}

export async function saveGoogleAuthState(authState: GoogleAuthState) {
  if (Platform.OS === "web") {
    return;
  }

  await SecureStore.setItemAsync(GOOGLE_AUTH_STATE_KEY, JSON.stringify(authState));
}

export async function getSavedGoogleAuthState(): Promise<GoogleAuthState | null> {
  if (Platform.OS === "web") {
    return null;
  }

  const raw = await SecureStore.getItemAsync(GOOGLE_AUTH_STATE_KEY);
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
  if (Platform.OS === "web") {
    return;
  }

  await SecureStore.deleteItemAsync(GOOGLE_AUTH_STATE_KEY);
}
