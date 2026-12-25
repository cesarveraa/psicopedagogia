import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../../../../components/ErrorMessage";
import { getSingleSCE, updateSCE } from "../../../../services/index/sces";
import { getAllEstudiantes } from "../../../../services/index/estudiante";
import StudentCard from "../../../../components/StudentCard";

const EditSCE = () => {
  const { slug } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userState = useSelector(state => state.user);
  const [sceData, setSceData] = useState({
    quienesSomos: "",
    desdeCuandoExiste: "",
    dataGroup: "",
    quienesConforman: "",
    members: [],
    comoUnirse: [],
    accionesInvestigativas: [],
    presenteInvestigacion: []
  });
  const [photosToDelete, setPhotosToDelete] = useState([]);
  const [allEstudiantes, setAllEstudiantes] = useState([]);

  const { isLoading, isError, data } = useQuery({
    queryKey: ["sce", slug],
    queryFn: () => getSingleSCE(slug),
    onSuccess: (data) => {
      if (data?.sce) {
        setSceData({
          quienesSomos: data.sce.quienesSomos || "",
          desdeCuandoExiste: data.sce.desdeCuandoExiste || "",
          dataGroup: data.sce.dataGroup || "",
          quienesConforman: data.sce.quienesConforman || "",
          members: data.sce.members || [],
          comoUnirse: data.sce.comoUnirse || [],
          accionesInvestigativas: data.sce.accionesInvestigativas || [],
          presenteInvestigacion: data.sce.presenteInvestigacion || []
        });
      } else {
        toast.error("Datos de SCE no encontrados");
      }
    },
    onError: (error) => {
      toast.error("Error al cargar los datos de SCE: " + error.message);
    },
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const fetchAllEstudiantes = async () => {
      try {
        const { data } = await getAllEstudiantes();
        setAllEstudiantes(data);
      } catch (error) {
        toast.error("Error al cargar los docentes: " + error.message);
      }
    };
    fetchAllEstudiantes();
  }, []);

  const { mutate, isLoading: isUpdating } = useMutation({
    mutationFn: ({ updatedData, slug, token }) => updateSCE(slug, updatedData, token),
    onSuccess: () => {
      toast.success("About Us updated successfully");
      queryClient.invalidateQueries(["sce", slug]);
      navigate(`/admin/sce/edit/${slug}`, { replace: true });
    },
    onError: (error) => {
      toast.error(error.message);
      console.error(error);
    },
  });

  const handleImageChange = (e, index, section) => {
    const file = e.target.files[0];
    if (file) {
      const updatedPhotos = sceData[section].map((photo, idx) =>
        idx === index ? { ...photo, file, url: URL.createObjectURL(file) } : photo
      );
      setSceData(prev => ({ ...prev, [section]: updatedPhotos }));
    }
  };
  

  const handleFileChange = (e, section) => {
    const files = Array.from(e.target.files);
    const newPhotos = files.map(file => ({ file, url: URL.createObjectURL(file), altText: "", caption: "" }));
    setSceData(prev => ({ ...prev, [section]: [...prev[section], ...newPhotos] }));
  };

  const markPhotoForDeletion = (index, section) => {
    const photoToDelete = sceData[section][index];
    setPhotosToDelete(prev => [...prev, photoToDelete]);
    setSceData(prev => ({ ...prev, [section]: prev[section].filter((_, idx) => idx !== index) }));
  };

  const handlePhotoChange = (index, field, value, section) => {
    const updatedPhotos = sceData[section].map((photo, idx) =>
      idx === index ? { ...photo, [field]: value } : photo
    );
    setSceData(prev => ({ ...prev, [section]: updatedPhotos }));
  };

  const handleInputChange = (field, value) => {
    setSceData(prev => ({ ...prev, [field]: value }));
  };

  const handleStepChange = (index, field, value) => {
    const updatedSteps = sceData.comoUnirse.map((step, idx) =>
      idx === index ? { ...step, [field]: value } : step
    );
    setSceData(prev => ({ ...prev, comoUnirse: updatedSteps }));
  };

  const addStep = () => {
    setSceData(prev => ({ ...prev, comoUnirse: [...prev.comoUnirse, { order: prev.comoUnirse.length + 1, title: "", description: "" }] }));
  };

  const removeStep = (index) => {
    const updatedSteps = sceData.comoUnirse.filter((_, idx) => idx !== index).map((step, idx) => ({ ...step, order: idx + 1 }));
    setSceData(prev => ({ ...prev, comoUnirse: updatedSteps }));
  };

  const addMember = (memberId) => {
    setSceData(prev => ({
      ...prev,
      members: [...prev.members, memberId]
    }));
  };

  const removeMember = (memberId) => {
    setSceData(prev => ({
      ...prev,
      members: prev.members.filter(id => id !== memberId)
    }));
  };

  const handleUpdateSCE = async () => {
    const updatedData = new FormData();

    updatedData.append('quienesSomos', sceData.quienesSomos);
    updatedData.append('desdeCuandoExiste', sceData.desdeCuandoExiste);
    updatedData.append('dataGroup', sceData.dataGroup);
    updatedData.append('quienesConforman', sceData.quienesConforman);
    updatedData.append('members', JSON.stringify(sceData.members));
    updatedData.append('comoUnirse', JSON.stringify(sceData.comoUnirse));
    updatedData.append('photosToDelete', JSON.stringify(photosToDelete));

    sceData.accionesInvestigativas.forEach((photoA, index) => {
      if (photoA.file) {
        updatedData.append('accionesInvestigativasP', photoA.file);
      }
      updatedData.append(`accionesInvestigativasP[${index}][title]`, photoA.title || '');
      updatedData.append(`accionesInvestigativasP[${index}][subtitle]`, photoA.subtitle || '');
      updatedData.append(`accionesInvestigativasP[${index}][description]`, photoA.description || '');
    });

    sceData.presenteInvestigacion.forEach((photoP, index) => {
      if (photoP.file) {
        updatedData.append('presenteInvestigacionP', photoP.file);
      }
      updatedData.append(`presenteInvestigacionP[${index}][title]`, photoP.title || '');
      updatedData.append(`presenteInvestigacionP[${index}][description]`, photoP.description || '');
    });

    for (let pair of updatedData.entries()) {
      console.log(pair[0], pair[1]);
    }

    const token = userState.userInfo.token;
    try {
      const data = await updateSCE(slug, updatedData, token);
      toast.success("SCE updated successfully");
      queryClient.invalidateQueries(["sce", slug]);
      navigate(`/admin/sce/edit/${slug}`, { replace: true });
    } catch (error) {
      toast.error(error.message);
      console.error(error);
    }
  };

  if (isLoading) return <p>Cargando...</p>;
  if (isError) return <ErrorMessage message="Couldn't fetch the about details" />;

  return (
    <div className="container mx-auto max-w-7xl p-5">
      <section className="bg-purple-400 text-white text-center py-4 text-4xl font-bold uppercase">
        Página de SCE
      </section>

      <div className="mt-4">
        <label htmlFor="quienesSomos" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Quienes Somos:
        </label>
        <textarea
          id="quienesSomos"
          value={sceData.quienesSomos}
          onChange={(e) => handleInputChange('quienesSomos', e.target.value)}
          placeholder="Descripción de quienes somos"
          rows="4"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="desdeCuandoExiste" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Desde Cuando Existe:
        </label>
        <input
          id="desdeCuandoExiste"
          type="text"
          value={sceData.desdeCuandoExiste}
          onChange={(e) => handleInputChange('desdeCuandoExiste', e.target.value)}
          placeholder="Desde cuando existe"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="dataGroup" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Grupo de Datos:
        </label>
        <input
          id="dataGroup"
          type="text"
          value={sceData.dataGroup}
          onChange={(e) => handleInputChange('dataGroup', e.target.value)}
          placeholder="Grupo de datos"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="quienesConforman" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Quienes Conforman:
        </label>
        <input
          id="quienesConforman"
          type="text"
          value={sceData.quienesConforman}
          onChange={(e) => handleInputChange('quienesConforman', e.target.value)}
          placeholder="Quienes conforman"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <section className="bg-orange-200 w-full text-center py-4 text-4xl font-bold uppercase">
        Miembros
      </section>

      <div className="mt-4">
        <h3 className="text-2xl font-bold mb-3">Miembros Agregados</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {sceData.members.map(memberId => {
            const estudiante = allEstudiantes.find(e => e._id === memberId);
            return estudiante ? (
              <div key={estudiante._id} className="relative">
                <StudentCard
                  id={estudiante._id}
                  imageSrc={estudiante.foto}
                  name={estudiante.nombre}
                  role={estudiante.departamento}
                  email={estudiante.email}
                />
                <button
                  onClick={() => removeMember(estudiante._id)}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full"
                >
                  Quitar
                </button>
              </div>
            ) : null;
          })}
        </div>
        <div className="mt-4">
          <h3 className="text-2xl font-bold mb-3">Agregar Miembro</h3>
          <select
            onChange={(e) => addMember(e.target.value)}
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          >
            <option value="">Selecciona un estudiante</option>
            {allEstudiantes
              .filter(estudiante => !sceData.members.includes(estudiante._id))
              .map(estudiante => (
                <option key={estudiante._id} value={estudiante._id}>
                  {estudiante.nombre}
                </option>
              ))}
          </select>
        </div>
      </div>

      <section className="bg-orange-200 w-full text-center py-4 text-4xl font-bold uppercase">
        Como Unirse
      </section>

      <div className="mt-4">
        <h3 className="text-2xl font-bold mb-3">Pasos para unirse</h3>
        {sceData.comoUnirse.map((step, index) => (
          <div key={index} className="mb-4">
            <label htmlFor={`stepTitle-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
              Paso {index + 1} - Titulo:
            </label>
            <input
              id={`stepTitle-${index}`}
              type="text"
              value={step.title}
              onChange={(e) => handleStepChange(index, 'title', e.target.value)}
              placeholder="Título del paso"
              className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
            />
            <label htmlFor={`stepDescription-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
              Descripción:
            </label>
            <textarea
              id={`stepDescription-${index}`}
              value={step.description}
              onChange={(e) => handleStepChange(index, 'description', e.target.value)}
              placeholder="Descripción del paso"
              rows="2"
              className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
            />
            <button onClick={() => removeStep(index)} className="mt-2 text-red-500">Eliminar Paso</button>
          </div>
        ))}
        <button onClick={addStep} className="mt-2 mb-4 bg-blue-500 text-white px-4 py-2 rounded">
          Agregar otro Paso
        </button>
      </div>

      <section className="bg-orange-200 w-full text-center py-4 text-4xl font-bold uppercase">
        Acciones Investigativas
      </section>

      <div className="flex flex-wrap -mx-2">
        {sceData.accionesInvestigativas.map((photo, index) => (
          <div key={index} className="px-2 w-full md:w-1/2">
            <div className="mb-4">
              <img
                src={photo.url}
                alt={`Selected ${index + 1}`}
                className="mt-4 rounded-lg w-full"
              />
              <label htmlFor={`photoAltText-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
                Titulo de la imagen:
              </label>
              <input
                id={`photoAltText-${index}`}
                type="text"
                value={photo.title}
                onChange={(e) => handlePhotoChange(index, 'title', e.target.value, 'accionesInvestigativas')}
                placeholder="Enter alt text"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <label htmlFor={`photoCaption-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
                Subtítulo:
              </label>
              <input
                id={`photoCaption-${index}`}
                type="text"
                value={photo.subtitle}
                onChange={(e) => handlePhotoChange(index, 'subtitle', e.target.value, 'accionesInvestigativas')}
                placeholder="Enter caption"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <label htmlFor={`photoDescription-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
                Descripción:
              </label>
              <input
                id={`photoDescription-${index}`}
                type="text"
                value={photo.description}
                onChange={(e) => handlePhotoChange(index, 'description', e.target.value, 'accionesInvestigativas')}
                placeholder="Enter description"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <button onClick={() => markPhotoForDeletion(index, 'accionesInvestigativas')} className="mt-2 text-red-500">Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor="accionesInvestigativasPicture" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Sube Fotos:
        </label>
        <input
          type="file"
          id="accionesInvestigativasPicture"
          onChange={(e) => handleFileChange(e, 'accionesInvestigativas')}
          multiple
          className="hidden"
        />
        <label
          htmlFor="accionesInvestigativasPicture"
          className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded inline-block"
        >
          Seleccionar Fotos
        </label>
      </div>

      <section className="bg-orange-200 w-full text-center py-4 text-4xl font-bold uppercase">
        Presente Investigación
      </section>

      <div className="flex flex-wrap -mx-2">
        {sceData.presenteInvestigacion.map((photo, index) => (
          <div key={index} className="px-2 w-full md:w-1/2">
            <div className="mb-4">
              <img
                src={photo.url}
                alt={`Selected ${index + 1}`}
                className="mt-4 rounded-lg w-full"
              />
              <label htmlFor={`photoAltTextP-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
                Titulo de la imagen:
              </label>
              <input
                id={`photoAltTextP-${index}`}
                type="text"
                value={photo.title}
                onChange={(e) => handlePhotoChange(index, 'title', e.target.value, 'presenteInvestigacion')}
                placeholder="Enter alt text"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <label htmlFor={`photoDescriptionP-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
                Descripción:
              </label>
              <input
                id={`photoDescriptionP-${index}`}
                type="text"
                value={photo.description}
                onChange={(e) => handlePhotoChange(index, 'description', e.target.value, 'presenteInvestigacion')}
                placeholder="Enter description"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <button onClick={() => markPhotoForDeletion(index, 'presenteInvestigacion')} className="mt-2 text-red-500">Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor="presenteInvestigacionPicture" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Sube Fotos:
        </label>
        <input
          type="file"
          id="presenteInvestigacionPicture"
          onChange={(e) => handleFileChange(e, 'presenteInvestigacion')}
          multiple
          className="hidden"
        />
        <label
          htmlFor="presenteInvestigacionPicture"
          className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded inline-block"
        >
          Seleccionar Fotos
        </label>
      </div>

      <button
        onClick={handleUpdateSCE}
        disabled={isUpdating}
        className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      >
        Actualizar SCE
      </button>
    </div>
  );
};

export default EditSCE;
