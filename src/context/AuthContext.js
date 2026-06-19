import React, { createContext, useEffect, useReducer } from "react";
import { getActiveReservationByUser } from "../database/reservationService";
import {
  addUserPoints,
  clearSavedSession,
  getSavedSessionUserId,
  getUserById,
  registerUser as registerUserService,
  saveUserSession,
  updateUserBalance,
  verifyCredentials,
} from "../database/userService";

const initialState = {
  user: null,
  reservation: null,
  restoring: true,
};

function authReducer(state, action) {
  switch (action.type) {
    case "RESTORE_SESSION":
      return {
        ...state,
        user: action.payload.user,
        reservation: action.payload.reservation,
        restoring: false,
      };
    case "LOGIN":
      return {
        ...state,
        user: action.payload.user,
        reservation: action.payload.reservation,
        restoring: false,
      };
    case "LOGOUT":
      return {
        user: null,
        reservation: null,
        restoring: false,
      };
    case "UPDATE_USER":
      return {
        ...state,
        user: action.payload.user,
        reservation: action.payload.reservation,
      };
    default:
      return state;
  }
}

export const AuthContext = createContext({
  user: null,
  reservation: null,
  restoring: true,
  login: async () => {},
  logout: async () => {},
  register: async () => {},
  refreshUser: async () => {},
  addBalance: async () => {},
  addPoints: async () => {},
});

export function useAuth() {
  return React.useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    async function restoreSession() {
      try {
        const userId = await getSavedSessionUserId();
        if (userId) {
          const user = await getUserById(userId);
          const reservation = await getActiveReservationByUser(userId);
          dispatch({ type: "RESTORE_SESSION", payload: { user, reservation } });
        } else {
          dispatch({
            type: "RESTORE_SESSION",
            payload: { user: null, reservation: null },
          });
        }
      } catch (error) {
        console.error("Failed to restore session", error);
        dispatch({
          type: "RESTORE_SESSION",
          payload: { user: null, reservation: null },
        });
      }
    }

    restoreSession();
  }, []);

  const login = async (email, password) => {
    const user = await verifyCredentials(email, password);
    if (!user) {
      throw new Error("Credenciales inválidas");
    }

    await saveUserSession(user.id);
    const reservation = await getActiveReservationByUser(user.id);
    dispatch({ type: "LOGIN", payload: { user, reservation } });
    return user;
  };

  const logout = async () => {
    await clearSavedSession();
    dispatch({ type: "LOGOUT" });
  };

  const register = async (data) => {
    const user = await registerUserService(data);
    await saveUserSession(user.id);
    dispatch({ type: "LOGIN", payload: { user, reservation: null } });
    return user;
  };

  const refreshUser = async () => {
    if (!state.user) {
      return;
    }

    const user = await getUserById(state.user.id);
    const reservation = await getActiveReservationByUser(state.user.id);
    dispatch({ type: "UPDATE_USER", payload: { user, reservation } });
    return user;
  };

  const addBalance = async (amount) => {
    if (!state.user) {
      return null;
    }

    const user = await updateUserBalance(state.user.id, amount);
    const reservation = await getActiveReservationByUser(state.user.id);
    dispatch({ type: "UPDATE_USER", payload: { user, reservation } });
    return user;
  };

  const addPoints = async (points) => {
    if (!state.user) {
      return null;
    }

    const user = await addUserPoints(state.user.id, points);
    const reservation = await getActiveReservationByUser(state.user.id);
    dispatch({ type: "UPDATE_USER", payload: { user, reservation } });
    return user;
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        reservation: state.reservation,
        restoring: state.restoring,
        login,
        logout,
        register,
        refreshUser,
        addBalance,
        addPoints,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
