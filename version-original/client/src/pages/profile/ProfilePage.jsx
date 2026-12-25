import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { useMemo } from "react";
import { toast } from "react-hot-toast";
import MainLayout from "../../components/MainLayout";
import ProfilePicture from "../../components/ProfilePicture";
import { getUserProfile, updateProfile, requestPasswordReset, resetPassword, verifyResetToken } from "../../services/index/users";
import { userActions } from "../../store/reducers/userReducers";

const ProfilePage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const userState = useSelector((state) => state.user);
  const [resetTokenSent, setResetTokenSent] = useState(false);
  const [verificationCodeValid, setVerificationCodeValid] = useState(false);

  const { data: profileData, isLoading: profileIsLoading } = useQuery({
    queryFn: () => {
      return getUserProfile({ token: userState.userInfo.token });
    },
    queryKey: ["profile"],
  });

  const { mutate: updateMutate, isLoading: updateProfileIsLoading } = useMutation({
    mutationFn: ({ name, email, password }) => {
      return updateProfile({
        token: userState.userInfo.token,
        userData: { name, email, password },
        userId: userState.userInfo._id,
      });
    },
    onSuccess: (data) => {
      dispatch(userActions.setUserInfo(data));
      localStorage.setItem("account", JSON.stringify(data));
      queryClient.invalidateQueries(["profile"]);
      toast.success("Profile is updated");
    },
    onError: (error) => {
      toast.error(error.message);
      console.log(error);
    },
  });

  const { mutate: requestPasswordResetMutate, isLoading: requestPasswordResetLoading } = useMutation({
    mutationFn: (email) => {
      return requestPasswordReset(email);
    },
    onSuccess: () => {
      toast.success("Correo de verificación enviado");
      setResetTokenSent(true);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const { mutate: verifyResetTokenMutate, isLoading: verifyResetTokenLoading } = useMutation({
    mutationFn: (token) => {
      return verifyResetToken(token);
    },
    onSuccess: () => {
      toast.success("Código verificado correctamente");
      setVerificationCodeValid(true);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Error al verificar el código");
    },
  });
  
  const verifyCodeHandler = () => {
    const values = getValues();
    verifyResetTokenMutate(values.verificationCode);
  };
  

  const { mutate: resetPasswordMutate, isLoading: resetPasswordLoading } = useMutation({
    mutationFn: ({ token, password }) => {
      return resetPassword(token, password);
    },
    onSuccess: () => {
      toast.success("Contraseña actualizada correctamente");
      setResetTokenSent(false);
      setVerificationCodeValid(false);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    if (!userState.userInfo) {
      navigate("/");
    }
  }, [navigate, userState.userInfo]);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    getValues,
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      verificationCode: "",
      newPassword: "",
    },
    values: useMemo(() => {
      return {
        name: profileIsLoading ? "" : profileData.name,
        email: profileIsLoading ? "" : profileData.email,
      };
    }, [profileData?.email, profileData?.name, profileIsLoading]),
    mode: "onChange",
  });

  const submitHandler = (data) => {
    const { name, email, password, verificationCode, newPassword } = data;
    if (verificationCode && newPassword) {
      resetPasswordMutate({ token: verificationCode, password: newPassword });
    } else {
      updateMutate({ name, email, password });
    }
  };

  const requestPasswordResetHandler = () => {
    requestPasswordResetMutate(userState.userInfo.email);
  };

  return (
    <MainLayout>
      <section className="container mx-auto px-5 py-10">
        <div className="w-full max-w-sm mx-auto">
          <ProfilePicture avatar={profileData?.avatar} />
          <form onSubmit={handleSubmit(submitHandler)}>
            <div className="flex flex-col mb-6 w-full">
              <label
                htmlFor="name"
                className="text-[#5a7184] font-semibold block"
              >
                Nombre
              </label>
              <input
                type="text"
                id="name"
                {...register("name", {
                  minLength: {
                    value: 1,
                    message: "Name length must be at least 1 character",
                  },
                  required: {
                    value: true,
                    message: "Name is required",
                  },
                })}
                placeholder="Enter name"
                className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.name ? "border-red-500" : "border-[#c3cad9]"
                  }`}
              />
              {errors.name?.message && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.name?.message}
                </p>
              )}
            </div>
            <div className="flex flex-col mb-6 w-full">
              <label
                htmlFor="email"
                className="text-[#5a7184] font-semibold block"
              >
                Email
              </label>
              <input
                type="email"
                id="email"
                {...register("email", {
                  pattern: {
                    value:
                      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
                    message: "Enter a valid email",
                  },
                  required: {
                    value: true,
                    message: "Email is required",
                  },
                })}
                placeholder="Enter email"
                className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.email ? "border-red-500" : "border-[#c3cad9]"
                  }`}
              />
              {errors.email?.message && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.email?.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={requestPasswordResetHandler}
              className="bg-primary text-white font-bold text-lg py-4 px-8 w-full rounded-lg mb-6 disabled:opacity-70 disabled:cursor-not-allowed"
              disabled={requestPasswordResetLoading}
            >
              {requestPasswordResetLoading ? 'Enviando...' : 'Solicitar Cambio de Contraseña'}
            </button>
            {resetTokenSent && (
              <>
                <div className="flex flex-col mb-6 w-full">
                  <label
                    htmlFor="verificationCode"
                    className="text-[#5a7184] font-semibold block"
                  >
                    Código de Verificación
                  </label>
                  <input
                    type="text"
                    id="verificationCode"
                    {...register("verificationCode", {
                      required: {
                        value: true,
                        message: "El código de verificación es requerido",
                      },
                    })}
                    placeholder="Ingrese el código de verificación"
                    className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.verificationCode ? "border-red-500" : "border-[#c3cad9]"
                      }`}
                  />
                  {errors.verificationCode?.message && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.verificationCode?.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={verifyCodeHandler}
                  className="bg-secondary text-black font-bold text-lg py-4 px-8 w-full rounded-lg mb-6"
                  disabled={verifyResetTokenLoading}
                >
                  {verifyResetTokenLoading ? 'Verificando...' : 'Verificar Código'}
                </button>
                {verificationCodeValid && (
                  <div className="flex flex-col mb-6 w-full">
                    <label
                      htmlFor="newPassword"
                      className="text-[#5a7184] font-semibold block"
                    >
                      Nueva Contraseña
                    </label>
                    <input
                      type="password"
                      id="newPassword"
                      {...register("newPassword", {
                        required: {
                          value: true,
                          message: "La nueva contraseña es requerida",
                        },
                        minLength: {
                          value: 6,
                          message: "La contraseña debe tener al menos 6 caracteres",
                        },
                      })}
                      placeholder="Ingrese la nueva contraseña"
                      className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.newPassword ? "border-red-500" : "border-[#c3cad9]"
                        }`}
                    />
                    {errors.newPassword?.message && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.newPassword?.message}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
            <button
              type="submit"
              disabled={!isValid || profileIsLoading || updateProfileIsLoading || resetPasswordLoading}
              className="bg-primary text-white font-bold text-lg py-4 px-8 w-full rounded-lg mb-6 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {resetPasswordLoading ? 'Actualizando...' : 'Actualizar'}
            </button>
          </form>
        </div>
      </section>
    </MainLayout>
  );
};

export default ProfilePage;
