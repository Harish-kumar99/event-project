import React, { createContext, useState } from "react";
import api from "../utils/axios"

export const AuthContext = createContext();

const getInitialUser = () => {
    try {
        const storedUser = localStorage.getItem("user");
        const token = localStorage.getItem("token");
        if (storedUser && token) {
            return JSON.parse(storedUser);
        }
    } catch (error) {
        console.error("Failed to restore user from localStorage:", error);
    }
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    return null;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(getInitialUser);
    const [loading] = useState(false);

    const login = async (email, password) => {
        try {
            // console.log(email, password)
            const { data } = await api.post("/auth/login", {email, password});
            // console.log(data)
            setUser(data)
            localStorage.setItem("user", JSON.stringify(data))
            localStorage.setItem("token", data.token);
            return data;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    const logout = () => {
        setUser(null)
        localStorage.removeItem("user");
        localStorage.removeItem("token");
    }

    const verifyOtp = async (email, otp) => {
        try {
            const { data } = await api.post("/auth/verify-otp", {email, otp});
            setUser(data)
            localStorage.setItem("user", JSON.stringify(data))
            localStorage.setItem("token", data.token);
            return data;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    const register = async (name, email, password) => {
        try {
            const { data } = await api.post("/auth/register", {name, email, password});
            return data;
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    return (
        <AuthContext.Provider value={{user, login, logout, verifyOtp, register, loading}}>
            {children}
        </AuthContext.Provider>
    )
}

