import { useWindowSize } from "@uidotdev/usehooks";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  FaComments,
  FaHome,
  FaUser,
  FaMicroscope,
  FaNewspaper,
  FaShopify,
  FaBell,
  FaBook,
  FaGraduationCap,
  FaChalkboardTeacher,
  FaCertificate
} from "react-icons/fa";
import { MdDashboard, MdSchool } from "react-icons/md";
import { AiFillDashboard, AiOutlineClose, AiOutlineMenu } from "react-icons/ai";
import {  MdEditDocument, MdOutlineEdit } from "react-icons/md";
import { useSelector } from "react-redux";
import { images } from "../../../../constants";
import { createBook } from "../../../../services/index/books";
import { createPost } from "../../../../services/index/posts";
import { getAllOrders } from '../../../../services/index/orders';
import NavItem from "./NavItem";
import NavItemCollapse from "./NavItemCollapse";

const Header = () => {
  const navigate = useNavigate();
  const userState = useSelector((state) => state.user);
  const queryClient = useQueryClient();
  const [isMenuActive, setIsMenuActive] = useState(false);
  const [activeNavName, setActiveNavName] = useState("dashboard");
  const [openSubMenus, setOpenSubMenus] = useState({});
  const windowSize = useWindowSize();

  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: () => getAllOrders(userState.userInfo.token),
    refetchOnWindowFocus: false,
  });

  const unviewedOrdersCount = orders?.filter(order => !order.vistoPorAdmin).length || 0;

  const { mutate: mutateCreatePost, isLoading: isLoadingCreatePost } = useMutation({
    mutationFn: ({ token }) => createPost({ token }),
    onSuccess: (data) => {
      queryClient.invalidateQueries(["posts"]);
      toast.success("El post se creó correctamente, edítalo ahora!");
      navigate(`/admin/posts/manage/edit/${data.slug}`);
    },
    onError: (error) => {
      toast.error(error.message);
      console.log(error);
    },
  });

  const { mutate: mutateCreateBook, isLoading: isLoadingCreateBook } = useMutation({
    mutationFn: ({ token }) => createBook({ token }),
    onSuccess: (data) => {
      queryClient.invalidateQueries(["books"]);
      toast.success("El libro se creó correctamente, edítalo ahora!");
      navigate(`/admin/books/manage/edit/${data.slug}`);
    },
    onError: (error) => {
      toast.error(error.message);
      console.log(error);
    },
  });

  const toggleMenuHandler = () => {
    setIsMenuActive((prevState) => !prevState);
  };

  useEffect(() => {
    if (windowSize.width < 1024) {
      setIsMenuActive(false);
    } else {
      setIsMenuActive(true);
    }
  }, [windowSize.width]);

  const handleCreateNewPost = ({ token }) => {
    mutateCreatePost({ token });
  };
  const handleCreateNewBook = ({ token }) => {
    mutateCreateBook({ token });
  };

  const toggleSubMenu = (subMenuName) => {
    setOpenSubMenus((prevState) => ({
      ...prevState,
      [subMenuName]: !prevState[subMenuName],
    }));
  };

  return (
    <header className="flex h-fit w-full items-center justify-between p-4 lg:h-full lg:max-w-[300px] lg:flex-col lg:items-start lg:justify-start lg:p-0">
      {/* logo */}
      <Link to="/">
        <img src={images.Logo} alt="logo" className="w-16 lg:hidden" />
      </Link>
      {/* menu burger icon */}
      <div className="cursor-pointer lg:hidden">
        {isMenuActive ? (
          <AiOutlineClose className="w-6 h-6" onClick={toggleMenuHandler} />
        ) : (
          <AiOutlineMenu className="w-6 h-6" onClick={toggleMenuHandler} />
        )}
      </div>
      {/* sidebar container */}
      {isMenuActive && (
        <div className="fixed inset-0 lg:static lg:h-full lg:w-full">
          {/* underlay */}
          <div
            className="fixed inset-0 bg-black opacity-50 lg:hidden"
            onClick={toggleMenuHandler}
          />
          {/* sidebar */}
          <div className="fixed top-0 bottom-0 left-0 z-50 w-3/4 overflow-y-auto bg-white p-4 lg:static lg:h-full lg:w-full lg:p-6 text-dark-hard">
            <Link to="/">
              <img src={images.Logo} alt="logo" className="w-16" />
            </Link>
            <h4 className="mt-10 font-bold text-[#C7C7C7]">MENU PRINCIPAL</h4>
            {/* menu items */}
            <div className="mt-6 flex flex-col gap-y-[0.563rem]">
              <NavItem
                title="Dashboard"
                link="/admin"
                icon={<AiFillDashboard className="text-xl" />}
                name="dashboard"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
              />
              <NavItem
                title="Comentarios"
                link="/admin/comments"
                icon={<FaComments className="text-xl" />}
                name="comments"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
              />
              <NavItem
                title="Página de inicio"
                link="/admin/homepage/edit/home"
                icon={<FaHome className="text-xl" />}
                name="home"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
              />
              <NavItemCollapse
                title="Investigaciones"
                icon={<FaMicroscope className="text-xl" />}
                name="investigaciones"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["investigaciones"]}
                onClick={() => toggleSubMenu("investigaciones")}
              >
                <Link to="/admin/sce/edit/sce">Editar SCE</Link>
                <Link to="/admin/za/edit/za">Editar ZA</Link>
              </NavItemCollapse>
              <NavItemCollapse
                title="Tienda"
                icon={
                  <div className="relative">
                    <FaShopify className="text-xl" />
                    {unviewedOrdersCount > 0 && (
                      <div className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs">
                        {unviewedOrdersCount}
                      </div>
                    )}
                  </div>
                }
                name="tienda"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["tienda"]}
                onClick={() => toggleSubMenu("tienda")}
              >
                <Link to="/admin/products/manage">Crear Producto</Link>
                <Link to="/admin/products/manage/list">Lista de productos</Link>
                <Link to="/admin/productCategories/list">Lista de categorías</Link>
                <Link to="/admin/formaPago/create">Crear Forma de Pago</Link>
                <Link to="/admin/formaPago/list">Formas de Pago</Link>
                <Link to="/admin/orders" className="relative flex items-center">
                  Administrar Pedidos
                  {unviewedOrdersCount > 0 && (
                    <div className="ml-2 relative">
                      <FaBell className="text-gray-700 text-xl" />
                      <div className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs">
                        {unviewedOrdersCount}
                      </div>
                    </div>
                  )}
                </Link>
              </NavItemCollapse>
              <NavItemCollapse
                title="Publicaciones"
                icon={<FaNewspaper className="text-xl" />}
                name="posts"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["posts"]}
                onClick={() => toggleSubMenu("posts")}
              >
                <Link to="/admin/posts/manage">Administra todos los posts</Link>
                <button
                  disabled={isLoadingCreatePost}
                  className="text-start disabled:opacity-60 disabled:cursor-not-allowed"
                  onClick={() =>
                    handleCreateNewPost({ token: userState.userInfo.token })
                  }
                >
                  Agrega un nuevo post
                </button>
                <Link to="/admin/categories/manage">Categorías</Link>
              </NavItemCollapse>
              <NavItemCollapse
                title="Libros"
                icon={<MdDashboard className="text-xl" />}
                name="books"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["books"]}
                onClick={() => toggleSubMenu("books")}
              >
                <Link to="/admin/books/manage">Administra todos los libros</Link>
                <button
                  disabled={isLoadingCreateBook}
                  className="text-start disabled:opacity-60 disabled:cursor-not-allowed"
                  onClick={() =>
                    handleCreateNewBook({ token: userState.userInfo.token })
                  }
                >
                  Agrega un nuevo libro
                </button>
                <Link to="/admin/book-categories/manage">Categorías de libros</Link>
              </NavItemCollapse>
              <NavItemCollapse
                title="Nosotros"
                icon={<MdOutlineEdit className="text-xl" />}
                name="nosotros"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["nosotros"]}
                onClick={() => toggleSubMenu("nosotros")}
              >
                <Link to="/admin/about/edit/about">Editar Sobre nosotros</Link>
                <Link to="/admin/contact/edit/contact">Editar Contáctanos</Link>
              </NavItemCollapse>
              <NavItem
                title="Formación"
                link="/admin/formacion"
                icon={<FaGraduationCap className="text-xl" />}
                name="formacion"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
              />
              <NavItemCollapse
                title="Pregrado"
                icon={<MdSchool className="text-xl" />}
                name="pregrado"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["pregrado"]}
                onClick={() => toggleSubMenu("pregrado")}
              >
                <Link to="/admin/formacion/pregrado/crear-perfil-estudiante">Crear perfil estudiante</Link>
                <Link to="/admin/formacion/pregrado/listar-perfiles-estudiantes">Listar perfiles estudiantes</Link>
              </NavItemCollapse>
              <NavItemCollapse
                title="Postgrado"
                icon={<FaChalkboardTeacher className="text-xl" />}
                name="postgrado"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["postgrado"]}
                onClick={() => toggleSubMenu("postgrado")}
              >
                <Link to="/admin/postgrado/crear-perfil">Crear perfil</Link>
                <Link to="/admin/postgrado/listar-perfiles">Listar perfiles</Link>
              </NavItemCollapse>
              <NavItemCollapse
                title="Formación continua"
                icon={<FaCertificate className="text-xl" />}
                name="formacion-continua"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
                isOpen={openSubMenus["formacion-continua"]}
                onClick={() => toggleSubMenu("formacion-continua")}
              >
                <Link to="/admin/formacion-continua/crear-perfil">Crear perfil</Link>
                <Link to="/admin/formacion-continua/listar-perfiles">Listar perfiles</Link>
              </NavItemCollapse>

              <NavItemCollapse
                title="Pulpi"
                icon={<MdEditDocument className="text-xl" />}
                name="pulpi"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
              >
                <Link to="/admin/pulpiComments">Administrar de comentarios</Link>
              </NavItemCollapse>

              <NavItem
                title="Usuarios"
                link="/admin/users/manage"
                icon={<FaUser className="text-xl" />}
                name="users"
                activeNavName={activeNavName}
                setActiveNavName={setActiveNavName}
              />
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
