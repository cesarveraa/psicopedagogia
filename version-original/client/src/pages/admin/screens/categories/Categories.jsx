import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { useDataTable } from "../../../../hooks/useDataTable";
import {
  createCategory,
  deleteCategory,
  getAllCategories,
} from "../../../../services/index/postCategories";
import { anadirCategoriaATodasLasPlataformas, eliminarCategoriaDeTodasLasPlataformas } from '../../../../services/index/dashboards';
import DataTable from "../../components/DataTable";

const Categories = () => {
  const [categoryTitle, seTcategoryTitle] = useState("");

  const { mutate: mutateCreateCategory, isLoading: isLoadingCreateCategory } =
    useMutation({
      mutationFn: ({ token, title }) => {
        return createCategory({
          token,
          title,
        });
      },
      onSuccess: (data) => {
        console.log(data.title);
        queryClient.invalidateQueries(["categorias"]);
        toast.success("Categoría creada");

        // Ahora también añadimos esta nueva categoría al dashboard
        anadirCategoriaATodasLasPlataformas({
          nuevaCategoria: data.title,  // Asume que el título de la categoría viene en la respuesta
          token: userState.userInfo.token
        }).then(response => {

        }).catch(error => {
          toast.error("Error añadiendo la categoría al dashboard: " + error.message);
        });
      },
      onError: (error) => {
        toast.error(error.message);
        console.log(error);
      },
    });

  const {
    userState,
    currentPage,
    searchKeyword,
    data: categoriesData,
    isLoading,
    isFetching,
    isLoadingDeleteData,
    queryClient,
    searchKeywordHandler,
    deleteDataHandler,
    submitSearchKeywordHandler,
    setCurrentPage,
  } = useDataTable({
    dataQueryFn: () => getAllCategories(searchKeyword, currentPage),
    dataQueryKey: "categorias",
    deleteDataMessage: "Categoria eliminada",
    mutateDeleteFn: async ({ slug, token }) => {
      try {
        // Obtener el título de la categoría a eliminar
        const category = categoriesData.data.find(cat => cat._id === slug);
        if (!category) {
          toast.error("Categoría no encontrada");
          return;
        }

        // Eliminar categoría del listado principal
        await deleteCategory({
          slug,
          token,
        });

        // Eliminar categoría de todas las plataformas en el dashboard
        await eliminarCategoriaDeTodasLasPlataformas(category.title, token);

        // Refrescar la consulta para actualizar el listado de categorías
        queryClient.invalidateQueries(["categorias"]);
      } catch (error) {
        toast.error("Error al eliminar categoría: " + error.message);
      }
    },
  });

  const handleCreateCategory = () => {
    mutateCreateCategory({
      token: userState.userInfo.token,
      title: categoryTitle,
    });
  };

  const showDeleteConfirmation = async (category, token) => {
    const confirmDelete = window.confirm(`¿Estás seguro de que quieres eliminar la categoría "${category.title}"? Esta acción no se puede deshacer.`);
    if (confirmDelete) {
      deleteDataHandler({
        slug: category._id,
        token: token,
      });
    }
  };

  return (
    <div className="grid grid-cols-12 gap-x-4">
      <div className="col-span-4 py-8">
        <h4 className="text-lg leading-tight">Añade una nueva categoría</h4>
        <div className="d-form-control w-full mt-6">
          <input
            value={categoryTitle}
            className="d-input d-input-bordered border-slate-300 !outline-slate-300 text-xl font-medium font-roboto text-dark-hard"
            onChange={(e) => seTcategoryTitle(e.target.value)}
            placeholder="titulo de la categoria"
          />
          <button
            disabled={isLoadingCreateCategory}
            type="button"
            onClick={handleCreateCategory}
            className="w-fit mt-3 bg-green-500 text-white font-semibold rounded-lg px-4 py-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Añade una categoría
          </button>
        </div>
      </div>
      <div className="col-span-8">
        <DataTable
          pageTitle=""
          dataListName="Categorias"
          searchInputPlaceHolder="Titulo de la categoría..."
          searchKeywordOnSubmitHandler={submitSearchKeywordHandler}
          searchKeywordOnChangeHandler={searchKeywordHandler}
          searchKeyword={searchKeyword}
          tableHeaderTitleList={["Título", "Creado a las", ""]}
          isLoading={isLoading}
          isFetching={isFetching}
          data={categoriesData?.data}
          setCurrentPage={setCurrentPage}
          currentPage={currentPage}
          headers={categoriesData?.headers}
          userState={userState}
        >
          {categoriesData?.data.map((category) => (
            <tr key={category._id}>
              <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                <div className="flex items-center">
                  <p className="text-gray-900 whitespace-no-wrap">
                    {category.title}
                  </p>
                </div>
              </td>
              <td className="px-5 py-5 text-sm bg-white border-b border-gray-200">
                <p className="text-gray-900 whitespace-no-wrap">
                  {new Date(category.createdAt).toLocaleDateString("en-US", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </td>
              <td className="px-5 py-5 text-sm bg-white border-b border-gray-200 space-x-5">
                <button
                  disabled={isLoadingDeleteData}
                  type="button"
                  className="text-red-600 hover:text-red-900 disabled:opacity-70 disabled:cursor-not-allowed"
                  onClick={() => {
                    showDeleteConfirmation(category, userState.userInfo.token);
                  }}
                >
                  Eliminar
                </button>
                <Link
                  to={`/admin/categories/manage/edit/${category?._id}`}
                  className="text-green-600 hover:text-green-900"
                >
                  Editar
                </Link>
              </td>
            </tr>
          ))}
        </DataTable>
      </div>
    </div>
  );
};

export default Categories;
