import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../../../../components/ErrorMessage";
import TeacherCard from "../../../../components/TeacherCard";
import { getSingleContactUs, updateContactUs } from "../../../../services/index/contactUs";
import { getAllDocentes } from "../../../../services/index/docentes";

const EditContactUs = () => {
  const { slug } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userState = useSelector(state => state.user);
  const [aboutData, setAboutData] = useState({
    photos: [],
    title: "",
    description: "",
    faculty: []
  });
  const [photosToDelete, setPhotosToDelete] = useState([]);
  const [allDocentes, setAllDocentes] = useState([]);

  const { isLoading, isError } = useQuery({
    queryKey: ["contact", slug],
    queryFn: () => getSingleContactUs(slug),
    onSuccess: (data) => {
      setAboutData({
        photos: data.contact.officeLocations || [],
        title: data.contact.title,
        description: data.contact.description,
        faculty: data.contact.faculty || []
      });
    },
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const fetchAllDocentes = async () => {
      try {
        const { data } = await getAllDocentes();
        setAllDocentes(data);
      } catch (error) {
        toast.error("Error al cargar los docentes: " + error.message);
      }
    };
    fetchAllDocentes();
  }, []);

  const { mutate, isLoading: isUpdating } = useMutation({
    mutationFn: ({ updatedData, slug, token }) => updateContactUs(slug, updatedData, token),
    onSuccess: () => {
      toast.success("About Us updated successfully");
      queryClient.invalidateQueries(["about", slug]);
      navigate(`/admin/about/edit/${slug}`, { replace: true });
    },
    onError: (error) => {
      toast.error(error.message);
      console.error(error);
    },
  });

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    const newPhotos = files.map(file => ({ file, url: URL.createObjectURL(file), title: "", subtitle: "", address: "" }));
    setAboutData(prev => ({ ...prev, photos: [...prev.photos, ...newPhotos] }));
  };

  const markPhotoForDeletion = (index) => {
    const photoToDelete = aboutData.photos[index];
    setPhotosToDelete(prev => [...prev, photoToDelete]);
    setAboutData(prev => ({ ...prev, photos: prev.photos.filter((_, idx) => idx !== index) }));
  };

  const handlePhotoChange = (index, field, value) => {
    const updatedPhotos = aboutData.photos.map((photo, idx) =>
      idx === index ? { ...photo, [field]: value } : photo
    );
    setAboutData(prev => ({ ...prev, photos: updatedPhotos }));
  };

  const handleInputChange = (field, value) => {
    setAboutData(prev => ({ ...prev, [field]: value }));
  };


  const addDocente = (docenteId) => {
    setAboutData(prev => ({
      ...prev,
      faculty: [...prev.faculty, docenteId]
    }));
  };

  const removeDocente = (docenteId) => {
    setAboutData(prev => ({
      ...prev,
      faculty: prev.faculty.filter(id => id !== docenteId)
    }));
  };

  const handleUpdateAbout = async () => {
    const updatedData = new FormData();

    updatedData.append('title', aboutData.title);
    updatedData.append('description', aboutData.description);
    updatedData.append('faculty', JSON.stringify(aboutData.faculty));
    updatedData.append('photosToDelete', JSON.stringify(photosToDelete));

    aboutData.photos.forEach((photo, index) => {
      if (photo.file) {
        updatedData.append('photos', photo.file);
      }
      updatedData.append(`photos[${index}][title]`, photo.title || '');
      updatedData.append(`photos[${index}][subtitle]`, photo.subtitle || '');
      updatedData.append(`photos[${index}][address]`, photo.address || '');
    });

    for (let pair of updatedData.entries()) {
      console.log(pair[0], pair[1]);
    }

    const token = userState.userInfo.token;
    try {
      const data = await updateContactUs(slug, updatedData, token);
      toast.success("Contact Us updated successfully");
      queryClient.invalidateQueries(["contact", slug]);
      navigate(`/admin/contact/edit/${slug}`, { replace: true });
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
        Página de Contáctanos
      </section>
      <div className="mt-4">
        <label htmlFor="title" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Titulo:
        </label>
        <input
          id="title"
          type="text"
          value={aboutData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
          placeholder="Title of the section"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="description" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Description Principal:
        </label>
        <textarea
          id="description"
          value={aboutData.description}
          onChange={(e) => handleInputChange('description', e.target.value)}
          placeholder="Main description text"
          rows="4"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <section className="bg-orange-200 w-full text-center py-4 text-4xl font-bold uppercase">
        Contactos
      </section>

      <div className="mt-4">
        <h3 className="text-2xl font-bold mb-3">Docentes Agregados</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {aboutData.faculty.map(docenteId => {
            const docente = allDocentes.find(d => d._id === docenteId);
            return docente ? (
              <div key={docente._id} className="relative">
                <TeacherCard
                  id={docente._id}
                  imageSrc={docente.foto}
                  name={docente.nombre}
                  role={docente.departamento}
                  email={docente.email}
                />
                <button
                  onClick={() => removeDocente(docente._id)}
                  className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full"
                >
                  Quitar
                </button>
              </div>
            ) : null;
          })}
        </div>
        <div className="mt-4">
          <h3 className="text-2xl font-bold mb-3">Agregar Docente</h3>
          <select
            onChange={(e) => addDocente(e.target.value)}
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          >
            <option value="">Selecciona un docente</option>
            {allDocentes
              .filter(docente => !aboutData.faculty.includes(docente._id))
              .map(docente => (
                <option key={docente._id} value={docente._id}>
                  {docente.nombre}
                </option>
              ))}
          </select>
        </div>
      </div>

      <section className="bg-orange-200 w-full text-center py-4 text-4xl font-bold uppercase">
        Oficinas
      </section>

      <div className="flex flex-wrap -mx-2">
        {aboutData.photos.map((photo, index) => (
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
                onChange={(e) => handlePhotoChange(index, 'title', e.target.value)}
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
                onChange={(e) => handlePhotoChange(index, 'subtitle', e.target.value)}
                placeholder="Enter caption"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <label htmlFor={`photoCaption-${index}`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
                Dirección:
              </label>
              <input
                id={`photoCaption-${index}`}
                type="text"
                value={photo.address}
                onChange={(e) => handlePhotoChange(index, 'address', e.target.value)}
                placeholder="Enter caption"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <button onClick={() => markPhotoForDeletion(index)} className="mt-2 text-red-500">Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <label htmlFor="aboutPicture" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
          Sube Fotos:
        </label>
        <input
          type="file"
          id="aboutPicture"
          onChange={handleFileChange}
          multiple
          className="hidden"
        />
        <label
          htmlFor="aboutPicture"
          className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded inline-block"
        >
          Seleccionar Fotos
        </label>
      </div>

      <button
        onClick={handleUpdateAbout}
        disabled={isUpdating}
        className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      >
        Actualizar Pagina de Contáctanos
      </button>
    </div>
  );
};

export default EditContactUs;
