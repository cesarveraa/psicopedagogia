import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { useDataTable } from "../../../../hooks/useDataTable";
import {
  createBookCategory,
  deleteBookCategory,
  getAllBookCategories,
} from "../../../../services/index/bookCategories";
import DataTable from "../../components/DataTable";

const CategoriesBooks = () => {
  const [categoryTitle, setCategoryTitle] = useState("");
  const queryClient = useQueryClient();

  const { mutate: mutateCreateCategory, isLoading: isLoadingCreateCategory } =
    useMutation({
      mutationFn: ({ token, title }) => {
        return createBookCategory({
          token,
          title,
        });
      },
      onSuccess: () => {
        queryClient.invalidateQueries(["bookCategories"]);
        toast.success("Categoría de libro creada");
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
    searchKeywordHandler,
    submitSearchKeywordHandler,
    deleteHandlerBook,
    setCurrentPage,
  } = useDataTable({
    dataQueryFn: () => getAllBookCategories(searchKeyword, currentPage),
    dataQueryKey: "bookCategories",
    deleteDataMessage: "Categoría de libro eliminada",
    mutateDeleteFn: ({ bookCategoryId, token }) => {
      return deleteBookCategory({
        bookCategoryId,
        token,
      });
    },
  });

  const handleCreateCategory = () => {
    mutateCreateCategory({
      token: userState.userInfo.token,
      title: categoryTitle,
    });
  };

  const handleDeleteCategory = (category) => {
    if (!category._id) {
      console.log(category); // Añadir este log para depuración
      toast.error("El ID de la categoría es inválido");
      return;
    }
    deleteHandlerBook({
      bookCategoryId: category._id,
      token: userState.userInfo.token,
    });
  };

  return (
    <div className="grid grid-cols-12 gap-x-4">
      <div className="col-span-4 py-8">
        <h4 className="text-lg leading-tight">Añade una nueva categoría de libro</h4>
        <div className="d-form-control w-full mt-6">
          <input
            value={categoryTitle}
            className="d-input d-input-bordered border-slate-300 !outline-slate-300 text-xl font-medium font-roboto text-dark-hard"
            onChange={(e) => setCategoryTitle(e.target.value)}
            placeholder="Título de la categoría"
          />
          <button
            disabled={isLoadingCreateCategory}
            type="button"
            onClick={handleCreateCategory}
            className="w-fit mt-3 bg-green-500 text-white font-semibold rounded-lg px-4 py-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Añadir categoría
          </button>
        </div>
      </div>
      <div className="col-span-8">
        <DataTable
          pageTitle=""
          dataListName="Categorías de Libros"
          searchInputPlaceHolder="Título de la categoría..."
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
                  onClick={() => handleDeleteCategory(category)}
                >
                  Eliminar
                </button>
                <Link
                  to={`/admin/book-categories/manage/edit/${category._id}`}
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

export default CategoriesBooks;
