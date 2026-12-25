import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { createEstudiante } from "../../../../../services/index/estudiante";
import Switch from "react-switch";
import { FaFacebook, FaTwitter, FaLinkedin, FaInstagram, FaTrash } from "react-icons/fa";

const AddStudentProfile = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const userState = useSelector((state) => state.user);
  const [formData, setFormData] = useState({
    nombre: "",
    carrera: "Psicopedagogía",
    foto: "",
    videoPresentacionUrl: "",
    email: "",
    añoIngreso: "",
    semestreActual: "",
    bio: "",
    caracteristicas: "",
    intereses: "",
    habilidades: "",
    proyectos: [],
    logrosAcademicos: [],
    redesSociales: {
      facebook: "",
      twitter: "",
      linkedIn: "",
      instagram: ""
    },
    tipo: "",
    cargo: "",
    telefono: "",
  });
  const [fotoPreview, setFotoPreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes("redesSociales")) {
      const key = name.split(".")[1];
      setFormData((prevState) => ({
        ...prevState,
        redesSociales: {
          ...prevState.redesSociales,
          [key]: value
        }
      }));
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const handleSwitchChange = (tipo) => {
    setFormData((prevState) => ({
      ...prevState,
      tipo: prevState.tipo === tipo ? "" : tipo,
      semestreActual: tipo === "Perfil de Estudiante Destacado" ? "10" : prevState.semestreActual,
      cargo: (prevState.tipo === "Perfil de Sociedad Científica" || prevState.tipo === "Perfil de Centro de Estudiantes") ? "" : prevState.cargo
    }));
  };

  const handleVideoUrlChange = (e) => {
    const { value } = e.target;
    setFormData((prevState) => ({
      ...prevState,
      videoPresentacionUrl: value
    }));
    const videoId = new URL(value).searchParams.get("v");
    setVideoPreview(`https://www.youtube.com/embed/${videoId}`);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prevState) => ({
        ...prevState,
        foto: file
      }));
      setFotoPreview(URL.createObjectURL(file));
    }
  };

  const handleProjectChange = (index, e) => {
    const { name, value } = e.target;
    const updatedProjects = [...formData.proyectos];
    updatedProjects[index] = {
      ...updatedProjects[index],
      [name]: value
    };
    setFormData({
      ...formData,
      proyectos: updatedProjects
    });
  };

  const handleAchievementChange = (index, e) => {
    const { name, value } = e.target;
    const updatedAchievements = [...formData.logrosAcademicos];
    updatedAchievements[index] = {
      ...updatedAchievements[index],
      [name]: value
    };
    setFormData({
      ...formData,
      logrosAcademicos: updatedAchievements
    });
  };

  const addProject = () => {
    setFormData({
      ...formData,
      proyectos: [
        ...formData.proyectos,
        { nombre: "", descripcion: "", url: "" }
      ]
    });
  };

  const removeProject = (index) => {
    const updatedProjects = formData.proyectos.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      proyectos: updatedProjects
    });
  };

  const addAchievement = () => {
    setFormData({
      ...formData,
      logrosAcademicos: [
        ...formData.logrosAcademicos,
        { titulo: "", descripcion: "", fecha: "" }
      ]
    });
  };

  const removeAchievement = (index) => {
    const updatedAchievements = formData.logrosAcademicos.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      logrosAcademicos: updatedAchievements
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = userState.userInfo.token;
    const userId = userState.userInfo._id;

    console.log("User ID:", userId);

    if (!formData.bio.trim()) {
      toast.error("La biografía es requerida");
      return;
    }
    if (!formData.añoIngreso.trim() || isNaN(parseInt(formData.añoIngreso))) {
      toast.error("El año de ingreso es requerido y debe ser un número");
      return;
    }
    if (!formData.tipo) {
      toast.error("Debes seleccionar un tipo de estudiante");
      return;
    }

    if (formData.tipo !== "Perfil de Estudiante Destacado") {
      if (!formData.semestreActual.trim() || isNaN(parseInt(formData.semestreActual))) {
        toast.error("El semestre actual es requerido y debe ser un número");
        return;
      }
    } else {
      formData.semestreActual = "10";
    }

    const convertToArray = (stringField) => stringField.split(",").map(item => item.trim()).filter(item => item);

    const formDataWithUser = {
      ...formData,
      añoIngreso: parseInt(formData.añoIngreso, 10),
      semestreActual: parseInt(formData.semestreActual, 10),
      caracteristicas: convertToArray(formData.caracteristicas),
      intereses: convertToArray(formData.intereses),
      habilidades: convertToArray(formData.habilidades),
      usuarioRegistrado: userId.replace(/"/g, '')
    };

    console.log("Año de Ingreso:", formDataWithUser.añoIngreso);
    console.log("Semestre Actual:", formDataWithUser.semestreActual);
    console.log("Caracteristicas:", formDataWithUser.caracteristicas);
    console.log("Intereses:", formDataWithUser.intereses);
    console.log("Habilidades:", formDataWithUser.habilidades);
    console.log("Redes Sociales:", formDataWithUser.redesSociales);

    try {
      const estudianteData = new FormData();
      Object.keys(formDataWithUser).forEach((key) => {
        if (key === "foto") {
          estudianteData.append(key, formDataWithUser[key]);
        } else if (key === "redesSociales") {
          estudianteData.append(key, JSON.stringify(formDataWithUser[key]));
        } else if (typeof formDataWithUser[key] === "string" || Array.isArray(formDataWithUser[key])) {
          estudianteData.append(key, JSON.stringify(formDataWithUser[key]));
        } else {
          estudianteData.append(key, formDataWithUser[key]);
        }
      });

      await createEstudiante({ estudianteData, token });
      toast.success("Perfil de estudiante creado exitosamente!");
      queryClient.invalidateQueries(["estudiantes"]);
      navigate("/admin/formacion/pregrado/listar-perfiles-estudiantes");
    } catch (error) {
      toast.error("Error al crear el perfil de estudiante.");
    }
  };

  return (
    <div className="container mx-auto max-w-7xl p-5">
      <section className="bg-purple-400 text-white text-center py-4 text-4xl font-bold uppercase">
        Agregar Perfil de Estudiante de Pregrado
      </section>
      <form onSubmit={handleSubmit}>
        <div className="mt-4">
          <label htmlFor="nombre" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Nombre:
          </label>
          <input
            id="nombre"
            type="text"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            placeholder="Nombre del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">Tipo de Perfil:</label>
          <div className="flex space-x-4">
            <label className="flex items-center space-x-2">
              <span>Perfil de Estudiante Destacado</span>
              <Switch
                checked={formData.tipo === "Perfil de Estudiante Destacado"}
                onChange={() => handleSwitchChange("Perfil de Estudiante Destacado")}
                offColor="#888"
                onColor="#0d6efd"
                uncheckedIcon={false}
                checkedIcon={false}
              />
            </label>
            <label className="flex items-center space-x-2">
              <span>Perfil de Sociedad Científica</span>
              <Switch
                checked={formData.tipo === "Perfil de Sociedad Científica"}
                onChange={() => handleSwitchChange("Perfil de Sociedad Científica")}
                offColor="#888"
                onColor="#0d6efd"
                uncheckedIcon={false}
                checkedIcon={false}
              />
            </label>
            <label className="flex items-center space-x-2">
              <span>Perfil de Centro de Estudiantes</span>
              <Switch
                checked={formData.tipo === "Perfil de Centro de Estudiantes"}
                onChange={() => handleSwitchChange("Perfil de Centro de Estudiantes")}
                offColor="#888"
                onColor="#0d6efd"
                uncheckedIcon={false}
                checkedIcon={false}
              />
            </label>
          </div>
        </div>
        {(formData.tipo === "Perfil de Sociedad Científica" || formData.tipo === "Perfil de Centro de Estudiantes") && (
          <div className="mt-4">
            <label htmlFor="cargo" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
              Cargo:
            </label>
            <input
              id="cargo"
              type="text"
              name="cargo"
              value={formData.cargo}
              onChange={handleChange}
              placeholder="Cargo del estudiante"
              className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
            />
          </div>
        )}
        <div className="mt-4">
          <label htmlFor="añoIngreso" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            {formData.tipo === "Perfil de Estudiante Destacado" ? "Año de Egreso" : "Año de Ingreso"}:
          </label>
          <input
            id="añoIngreso"
            type="number"
            name="añoIngreso"
            value={formData.añoIngreso}
            onChange={handleChange}
            placeholder={formData.tipo === "Perfil de Estudiante Destacado" ? "Año de egreso" : "Año de ingreso"}
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        {formData.tipo !== "Perfil de Estudiante Destacado" && (
          <div className="mt-4">
            <label htmlFor="semestreActual" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
              Semestre Actual:
            </label>
            <input
              id="semestreActual"
              type="number"
              name="semestreActual"
              value={formData.semestreActual}
              onChange={handleChange}
              placeholder="Semestre actual del estudiante"
              className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
            />
          </div>
        )}
        <div className="mt-4">
          <label htmlFor="carrera" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Carrera:
          </label>
          <input
            id="carrera"
            type="text"
            name="carrera"
            value={formData.carrera}
            onChange={handleChange}
            placeholder="Carrera del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label htmlFor="foto" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Foto:
          </label>
          <input
            id="foto"
            type="file"
            name="foto"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
            accept="image/*"
          />
          {fotoPreview && <img src={fotoPreview} alt="Previsualización de la foto" className="mt-2 rounded-lg w-48 h-48 object-cover" />}
        </div>
        <div className="mt-4">
          <label htmlFor="videoPresentacionUrl" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Video Presentación (URL):
          </label>
          <input
            id="videoPresentacionUrl"
            type="text"
            name="videoPresentacionUrl"
            value={formData.videoPresentacionUrl}
            onChange={handleVideoUrlChange}
            placeholder="URL del video de presentación"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
          {videoPreview && (
            <div className="mt-2 relative" style={{ width: '320px', height: '180px' }}>
              <iframe
                src={videoPreview}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                style={{ width: '100%', height: '100%' }}
                title="Previsualización del video"
              ></iframe>
            </div>
          )}
        </div>
        <div className="mt-4">
          <label htmlFor="email" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Correo Electrónico:
          </label>
          <input
            id="email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Correo electrónico del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label htmlFor="bio" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Biografía:
          </label>
          <textarea
            id="bio"
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            placeholder="Biografía del estudiante"
            rows="4"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label htmlFor="caracteristicas" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Características (separadas por comas):
          </label>
          <input
            id="caracteristicas"
            type="text"
            name="caracteristicas"
            value={formData.caracteristicas}
            onChange={handleChange}
            placeholder="Características del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label htmlFor="intereses" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Intereses (separadas por comas):
          </label>
          <input
            id="intereses"
            type="text"
            name="intereses"
            value={formData.intereses}
            onChange={handleChange}
            placeholder="Intereses del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label htmlFor="habilidades" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Habilidades (separadas por comas):
          </label>
          <input
            id="habilidades"
            type="text"
            name="habilidades"
            value={formData.habilidades}
            onChange={handleChange}
            placeholder="Habilidades del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">Proyectos:</label>
          {formData.proyectos.map((proyecto, index) => (
            <div key={index} className="mt-2">
              <input
                type="text"
                name="nombre"
                value={proyecto.nombre}
                onChange={(e) => handleProjectChange(index, e)}
                placeholder="Nombre del proyecto"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <input
                type="text"
                name="descripcion"
                value={proyecto.descripcion}
                onChange={(e) => handleProjectChange(index, e)}
                placeholder="Descripción del proyecto"
                className="block w-full mt-2 text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <input
                type="text"
                name="url"
                value={proyecto.url}
                onChange={(e) => handleProjectChange(index, e)}
                placeholder="URL del proyecto"
                className="block w-full mt-2 text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <button
                type="button"
                onClick={() => removeProject(index)}
                className="mt-2 bg-red-600 hover:bg-red-700 text-white font-bold py-1 px-4 rounded"
              >
                Eliminar Proyecto
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addProject}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Agregar Proyecto
          </button>
        </div>
        <div className="mt-4">
          <label className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">Logros Académicos:</label>
          {formData.logrosAcademicos.map((logro, index) => (
            <div key={index} className="mt-2">
              <input
                type="text"
                name="titulo"
                value={logro.titulo}
                onChange={(e) => handleAchievementChange(index, e)}
                placeholder="Título del logro"
                className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <input
                type="text"
                name="descripcion"
                value={logro.descripcion}
                onChange={(e) => handleAchievementChange(index, e)}
                placeholder="Descripción del logro"
                className="block w-full mt-2 text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <input
                type="date"
                name="fecha"
                value={logro.fecha}
                onChange={(e) => handleAchievementChange(index, e)}
                placeholder="Fecha del logro"
                className="block w-full mt-2 text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
              />
              <button
                type="button"
                onClick={() => removeAchievement(index)}
                className="mt-2 bg-red-600 hover:bg-red-700 text-white font-bold py-1 px-4 rounded"
              >
                Eliminar Logro
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addAchievement}
            className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Agregar Logro
          </button>
        </div>
        <div className="mt-4">
          <div className="flex items-center mb-2">
            <FaFacebook className="mr-2 text-blue-600" />
            <label htmlFor="facebook" className="text-sm font-medium text-black-900 dark:text-black-300">
              Facebook:
            </label>
          </div>
          <input
            id="facebook"
            type="text"
            name="redesSociales.facebook"
            value={formData.redesSociales.facebook}
            onChange={handleChange}
            placeholder="Facebook del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <div className="flex items-center mb-2">
            <FaTwitter className="mr-2 text-blue-400" />
            <label htmlFor="twitter" className="text-sm font-medium text-black-900 dark:text-black-300">
              Twitter:
            </label>
          </div>
          <input
            id="twitter"
            type="text"
            name="redesSociales.twitter"
            value={formData.redesSociales.twitter}
            onChange={handleChange}
            placeholder="Twitter del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <div className="flex items-center mb-2">
            <FaLinkedin className="mr-2 text-blue-700" />
            <label htmlFor="linkedIn" className="text-sm font-medium text-black-900 dark:text-black-300">
              LinkedIn:
            </label>
          </div>
          <input
            id="linkedIn"
            type="text"
            name="redesSociales.linkedIn"
            value={formData.redesSociales.linkedIn}
            onChange={handleChange}
            placeholder="LinkedIn del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <div className="flex items-center mb-2">
            <FaInstagram className="mr-2 text-pink-600" />
            <label htmlFor="instagram" className="text-sm font-medium text-black-900 dark:text-black-300">
              Instagram:
            </label>
          </div>
          <input
            id="instagram"
            type="text"
            name="redesSociales.instagram"
            value={formData.redesSociales.instagram}
            onChange={handleChange}
            placeholder="Instagram del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <div className="mt-4">
          <label htmlFor="telefono" className="block mb-2 text-sm font-medium text-black-900 dark:text-black-300">
            Teléfono:
          </label>
          <input
            id="telefono"
            type="text"
            name="telefono"
            value={formData.telefono}
            onChange={handleChange}
            placeholder="Teléfono del estudiante"
            className="block w-full text-sm text-gray-900 bg-white rounded-lg border border-gray-300 p-2.5 dark:text-white dark:bg-gray-800 dark:border-gray-600"
          />
        </div>
        <button
          type="submit"
          className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          Guardar
        </button>
      </form>
    </div>
  );
};

export default AddStudentProfile;
