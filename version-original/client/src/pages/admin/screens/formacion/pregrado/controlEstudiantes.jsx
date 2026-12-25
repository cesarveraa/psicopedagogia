import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { useSelector } from "react-redux";
import { useNavigate } from 'react-router-dom';
import { getAllEstudiantes, deleteEstudiante } from '../../../../../services/index/estudiante';

const EstudianteList = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userState = useSelector(state => state.user);

  const { data: estudiantesResponse, isLoading, isError } = useQuery({
    queryKey: ['estudiantes'],
    queryFn: getAllEstudiantes,
    refetchOnWindowFocus: false,
  });

  const estudiantes = estudiantesResponse ? estudiantesResponse.data : [];

  const { mutate: deleteEstudianteMutate, isLoading: isDeleting } = useMutation({
    mutationFn: ({ id, token }) => deleteEstudiante({ id, token }),
    onSuccess: () => {
      toast.success('Estudiante eliminado exitosamente');
      queryClient.invalidateQueries(['estudiantes']);
    },
    onError: (error) => {
      toast.error(error.message);
      console.error(error);
    },
  });

  const handleEdit = (id) => {
    navigate(`/admin/formacion/pregrado/editar-perfil-estudiante/${id}`);
  };

  const handleDelete = (id) => {
    const token = userState.userInfo.token;
    deleteEstudianteMutate({ id, token });
  };

  const handleCreateEstudiante = () => {
    navigate(`/admin/formacion/pregrado/crear-perfil-estudiante`);
  };

  if (isLoading) return <p>Cargando...</p>;
  if (isError) return <p>Error al cargar los estudiantes</p>;

  if (!Array.isArray(estudiantes) || estudiantes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-xl font-bold text-gray-700 mt-4">No hay perfiles de estudiantes disponibles. Cree nuevos perfiles.</p>
        <button
          onClick={handleCreateEstudiante}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded mb-4"
        >
          Crear Nuevo Perfil de Estudiante
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl p-5">
      <section className="bg-purple-400 text-white text-center py-4 text-4xl font-bold uppercase">
        Lista de Perfiles de Estudiantes
      </section>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {estudiantes.map((estudiante) => (
          <div key={estudiante._id} className="bg-white p-4 rounded-lg shadow-md">
            <img src={estudiante.foto} alt={estudiante.nombre} className="rounded-lg w-full h-48 object-cover" />
            <h3 className="mt-2 text-xl font-bold">{estudiante.nombre}</h3>
            <p className="text-gray-700">{estudiante.carrera}</p>
            <p className="text-gray-700">{estudiante.email}</p>
            <p className="text-gray-700">{estudiante.telefono}</p>
            <div className="mt-4 flex justify-between">
              <button
                onClick={() => handleEdit(estudiante._id)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
              >
                Editar
              </button>
              <button
                onClick={() => handleDelete(estudiante._id)}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
                disabled={isDeleting}
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EstudianteList;
