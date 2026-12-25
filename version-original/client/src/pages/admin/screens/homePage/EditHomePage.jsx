import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../../../../components/ErrorMessage";
import { getSingleHomePage, updateHomePage } from "../../../../services/index/homePages";
import Switch from "react-switch";

const EditHomePage = () => {
  const { slug } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userState = useSelector(state => state.user);
  const [previewEnabled, setPreviewEnabled] = useState(false);
  const [homeData, setHomeData] = useState({
    title: "",
    description: "",
    mision: "",
    vision: "",
    inscripciones: { state: false, url: "" },
    tarifario: { state: false, url: "" },
    planesPago: { state: false, url: "" },
    oportunidadesBeca: { state: false, url: "" },
    programaAgora: { state: false, url: "" },
  });

  const { isLoading, isError } = useQuery({
    queryKey: ["home", slug],
    queryFn: () => getSingleHomePage(slug),
    onSuccess: (data) => {
      setHomeData({
        title: data.home.title,
        description: data.home.description,
        mision: data.home.mision || "",
        vision: data.home.vision || "",
        inscripciones: data.home.inscripciones,
        tarifario: data.home.tarifario,
        planesPago: data.home.planesPago,
        oportunidadesBeca: data.home.oportunidadesBeca,
        programaAgora: data.home.programaAgora,
      });
    },
    refetchOnWindowFocus: false,
  });

  const { mutate, isLoading: isUpdating } = useMutation({
    mutationFn: ({ updatedData, slug, token }) => updateHomePage(slug, updatedData, token),
    onSuccess: () => {
      toast.success("Home Page updated successfully");
      queryClient.invalidateQueries(["home", slug]);
      navigate(`/admin/homepage/edit/${slug}`, { replace: true });
    },
    onError: (error) => {
      toast.error(error.message);
      console.error(error);
    },
  });

  const handleInputChange = (field, value) => {
    setHomeData(prev => ({ ...prev, [field]: value }));
  };

  const handleNestedInputChange = (field, nestedField, value) => {
    setHomeData(prev => ({
      ...prev,
      [field]: { ...prev[field], [nestedField]: value }
    }));
  };

  const handleUpdateHomePage = async () => {
    const token = userState.userInfo.token;
    try {
      const data = await updateHomePage(slug, homeData, token);
      toast.success("Home Page updated successfully");
      queryClient.invalidateQueries(["home", slug]);
      navigate(`/admin/homepage/edit/${slug}`, { replace: true });
    } catch (error) {
      toast.error(error.message);
      console.error(error);
    }
  };

  const isIframeBlocked = (url) => {
    const blockedSites = ["cajap.ucb.edu.bo"];
    return blockedSites.some(site => url.includes(site));
  };

  if (isLoading) return <p>Cargando...</p>;
  if (isError) return <ErrorMessage message="Couldn't fetch the home page details" />;

  return (
    <div className="container mx-auto max-w-7xl p-5">
      <section className="bg-purple-400 text-white text-center py-4 text-4xl font-bold uppercase">
        Página de Inicio
      </section>

      <div className="mt-4 flex items-center">
        <label htmlFor="preview-switch" className="text-2x2 font-bold mb-3 mr-3">
          Habilitar previsualización:
        </label>
        <Switch
          id="preview-switch"
          checked={previewEnabled}
          onChange={setPreviewEnabled}
          offColor="#888"
          onColor="#0d6efd"
          uncheckedIcon={false}
          checkedIcon={false}
        />
      </div>

      <div className="mt-4">
        <label htmlFor="title" className="text-2x2 font-bold mb-3">
          Titulo:
        </label>
        <input
          id="title"
          type="text"
          value={homeData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
          placeholder="Title of the section"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="description" className="text-2x2 font-bold mb-3">
          Description Principal:
        </label>
        <textarea
          id="description"
          value={homeData.description}
          onChange={(e) => handleInputChange('description', e.target.value)}
          placeholder="Main description text"
          rows="4"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="mision" className="text-2x2 font-bold mb-3">
          Misión:
        </label>
        <textarea
          id="mision"
          value={homeData.mision}
          onChange={(e) => handleInputChange('mision', e.target.value)}
          placeholder="Texto de la misión"
          rows="4"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      <div className="mt-4">
        <label htmlFor="vision" className="text-2x2 font-bold mb-3">
          Visión:
        </label>
        <textarea
          id="vision"
          value={homeData.vision}
          onChange={(e) => handleInputChange('vision', e.target.value)}
          placeholder="Texto de la visión"
          rows="4"
          className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
        />
      </div>

      {['inscripciones', 'tarifario', 'planesPago', 'oportunidadesBeca', 'programaAgora'].map((field) => (
        <div key={field} className="mt-4">
          <label htmlFor={`${field}-state`} className="text-2x2 font-bold mb-3">
            {field.charAt(0).toUpperCase() + field.slice(1)}:
          </label>
          <div className="flex items-center">
            <Switch
              id={`${field}-state`}
              checked={homeData[field].state}
              onChange={(checked) => handleNestedInputChange(field, 'state', checked)}
              offColor="#888"
              onColor="#0d6efd"
              uncheckedIcon={false}
              checkedIcon={false}
              className="mr-2"
            />
          </div>
          <div className="mt-2">
            <label htmlFor={`${field}-url`} className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
              URL:
            </label>
            <input
              type="text"
              id={`${field}-url`}
              value={homeData[field].url}
              onChange={(e) => handleNestedInputChange(field, 'url', e.target.value)}
              placeholder={`URL for ${field}`}
              className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
            />
            {homeData[field].url && previewEnabled && (
              isIframeBlocked(homeData[field].url) ? (
                <div className="mt-2">
                  <p className="text-red-600">Previsualización no disponible para este enlace.</p>
                  <a
                    href={homeData[field].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline"
                  >
                    Abrir enlace en una nueva pestaña
                  </a>
                </div>
              ) : (
                <iframe
                  src={homeData[field].url}
                  title={`${field}-preview`}
                  className="mt-2 w-full border border-gray-300 rounded-lg"
                  style={{ height: '400px' }}
                />
              )
            )}
          </div>
        </div>
      ))}

      <button
        onClick={handleUpdateHomePage}
        disabled={isUpdating}
        className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      >
        Actualizar Pagina de Inicio
      </button>
    </div>
  );
};

export default EditHomePage;
