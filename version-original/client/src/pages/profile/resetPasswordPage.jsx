import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { useMutation } from '@tanstack/react-query';
import { requestPasswordReset, verifyResetToken, resetPassword } from '../../services/index/users';
import MainLayout from "../../components/MainLayout";

const ResetPasswordPage = () => {
  const { register, handleSubmit, formState: { errors }, getValues } = useForm();
  const [emailSent, setEmailSent] = useState(false);
  const [verificationCodeValid, setVerificationCodeValid] = useState(false);
  const [loading, setLoading] = useState(false);

  const requestPasswordResetMutate = useMutation({
    mutationFn: (email) => {
      return requestPasswordReset(email);
    },
    onSuccess: () => {
      toast.success('Correo de verificación enviado');
      setEmailSent(true);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const verifyResetTokenMutate = useMutation({
    mutationFn: (token) => {
      return verifyResetToken(token);
    },
    onSuccess: () => {
      toast.success('Código verificado correctamente');
      setVerificationCodeValid(true);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const resetPasswordMutate = useMutation({
    mutationFn: ({ token, password }) => {
      return resetPassword(token, password);
    },
    onSuccess: () => {
      toast.success('Contraseña actualizada correctamente');
      setVerificationCodeValid(false);
      setEmailSent(false);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const requestPasswordResetHandler = (data) => {
    setLoading(true);
    requestPasswordResetMutate.mutate(data.email, {
      onSettled: () => setLoading(false)
    });
  };

  const verifyCodeHandler = () => {
    setLoading(true);
    const values = getValues();
    verifyResetTokenMutate.mutate(values.token, {
      onSettled: () => setLoading(false)
    });
  };

  const resetPasswordHandler = (data) => {
    setLoading(true);
    resetPasswordMutate.mutate({ token: data.token, password: data.password }, {
      onSettled: () => setLoading(false)
    });
  };

  return (
    <MainLayout>
      <section className="container mx-auto px-5 py-10">
        <div className="container mx-auto px-5 py-10">
          <form onSubmit={handleSubmit(emailSent ? (verificationCodeValid ? resetPasswordHandler : verifyCodeHandler) : requestPasswordResetHandler)}>
            {!emailSent && (
              <div className="flex flex-col mb-6 w-full">
                <label htmlFor="email" className="text-[#5a7184] font-semibold block">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  {...register('email', {
                    required: 'Email es requerido',
                    pattern: {
                      value: /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/,
                      message: 'Ingrese un email válido',
                    },
                  })}
                  placeholder="Ingrese email"
                  className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.email ? 'border-red-500' : 'border-[#c3cad9]'
                    }`}
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
              </div>
            )}
            {emailSent && !verificationCodeValid && (
              <div className="flex flex-col mb-6 w-full">
                <label htmlFor="token" className="text-[#5a7184] font-semibold block">
                  Código de Verificación
                </label>
                <input
                  type="text"
                  id="token"
                  {...register('token', {
                    required: 'El código es requerido',
                  })}
                  placeholder="Ingrese el código de verificación"
                  className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.token ? 'border-red-500' : 'border-[#c3cad9]'
                    }`}
                />
                {errors.token && <p className="text-red-500 text-xs mt-1">{errors.token.message}</p>}
                <button
                  type="button"
                  onClick={verifyCodeHandler}
                  className="bg-secondary text-black font-bold text-lg py-4 px-8 w-full rounded-lg mb-6"
                  disabled={loading}
                >
                  {loading ? 'Verificando...' : 'Verificar Código'}
                </button>
              </div>
            )}
            {verificationCodeValid && (
              <div className="flex flex-col mb-6 w-full">
                <label htmlFor="password" className="text-[#5a7184] font-semibold block">
                  Nueva Contraseña
                </label>
                <input
                  type="password"
                  id="password"
                  {...register('password', {
                    required: 'La contraseña es requerida',
                    minLength: {
                      value: 6,
                      message: 'La contraseña debe tener al menos 6 caracteres',
                    },
                  })}
                  placeholder="Ingrese la nueva contraseña"
                  className={`placeholder:text-[#959ead] text-dark-hard mt-3 rounded-lg px-5 py-4 font-semibold block outline-none border ${errors.password ? 'border-red-500' : 'border-[#c3cad9]'
                    }`}
                />
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
                <button
                  type="submit"
                  className="bg-primary text-white font-bold text-lg py-4 px-8 w-full rounded-lg mb-6"
                  disabled={loading}
                >
                  {loading ? 'Actualizando...' : 'Actualizar Contraseña'}
                </button>
              </div>
            )}
            {!emailSent && (
              <button
                type="submit"
                className="bg-primary text-white font-bold text-lg py-4 px-8 w-full rounded-lg mb-6"
                disabled={loading}
              >
                {loading ? 'Enviando...' : 'Enviar Correo de Verificación'}
              </button>
            )}
          </form>
        </div>
      </section>
    </MainLayout>
  );
};

export default ResetPasswordPage;
