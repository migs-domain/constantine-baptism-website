import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserPool,
  CognitoUserSession,
} from "amazon-cognito-identity-js";
import { SITE_CONFIG } from "@/config/site";

function getUserPool(): CognitoUserPool {
  if (!SITE_CONFIG.cognito.userPoolId || !SITE_CONFIG.cognito.clientId) {
    throw new Error("Cognito User Pool is not configured.");
  }
  return new CognitoUserPool({
    UserPoolId: SITE_CONFIG.cognito.userPoolId,
    ClientId: SITE_CONFIG.cognito.clientId,
  });
}

export function signInAdmin(
  email: string,
  password: string
): Promise<{ idToken: string; groups: string[]; email: string }> {
  return new Promise((resolve, reject) => {
    try {
      const pool = getUserPool();
      const user = new CognitoUser({ Username: email, Pool: pool });
      const authDetails = new AuthenticationDetails({
        Username: email,
        Password: password,
      });

      user.authenticateUser(authDetails, {
        onSuccess: (session: CognitoUserSession) => {
          const idToken = session.getIdToken().getJwtToken();
          const payload = session.getIdToken().decodePayload();
          const groups: string[] = payload["cognito:groups"] || [];
          resolve({ idToken, groups, email: payload.email || email });
        },
        onFailure: (err) => {
          reject(new Error(err.message || "Authentication failed"));
        },
        newPasswordRequired: () => {
          reject(
            new Error(
              "A new password is required. Please complete first-time password setup via AWS Cognito or CLI."
            )
          );
        },
      });
    } catch (err) {
      reject(err);
    }
  });
}

export function getCurrentSession(): Promise<{
  idToken: string;
  groups: string[];
  email: string;
} | null> {
  return new Promise((resolve) => {
    try {
      const pool = getUserPool();
      const user = pool.getCurrentUser();
      if (!user) return resolve(null);
      user.getSession(
        (err: Error | null, session: CognitoUserSession | null) => {
          if (err || !session || !session.isValid()) {
            return resolve(null);
          }
          const payload = session.getIdToken().decodePayload();
          resolve({
            idToken: session.getIdToken().getJwtToken(),
            groups: payload["cognito:groups"] || [],
            email: payload.email || "",
          });
        }
      );
    } catch {
      resolve(null);
    }
  });
}

export function signOutAdmin(): void {
  try {
    const pool = getUserPool();
    const user = pool.getCurrentUser();
    if (user) {
      user.signOut();
    }
  } catch {
    // Ignore when unconfigured
  }
}
