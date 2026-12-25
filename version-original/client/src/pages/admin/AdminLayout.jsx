import { Outlet, useNavigate } from "react-router-dom";
import Header from "./components/header/Header"; // Ajusta la ruta según tu estructura de archivos
import { useQuery } from "@tanstack/react-query";
import { getUserProfile } from "../../services/index/users";
import { useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import Skeleton from '@mui/material/Skeleton';
import Box from '@mui/material/Box';

const AdminLayout = () => {
  const navigate = useNavigate();
  const userState = useSelector((state) => state.user);

  const {
    data: profileData,
    isLoading: profileIsLoading,
    error: profileError,
  } = useQuery({
    queryFn: () => {
      return getUserProfile({ token: userState.userInfo.token });
    },
    queryKey: ["profile"],
    onSuccess: (data) => {
      if (!data?.admin) {
        navigate("/");
        toast.error("You are not allowed to access the admin panel");
      }
    },
    onError: (err) => {
      console.log(err);
      navigate("/");
      toast.error("You are not allowed to access the admin panel");
    },
  });

  if (profileIsLoading) {
    return (
      <div className="flex flex-col h-screen lg:flex-row bg-white">
        <header className="flex h-fit w-full items-center justify-between p-4 lg:h-full lg:max-w-[300px] lg:flex-col lg:items-start lg:justify-start lg:p-0">
          <Skeleton variant="rectangular" width={64} height={64} className="w-16 lg:hidden" />
          <Skeleton variant="rectangular" width={24} height={24} className="cursor-pointer lg:hidden" />
          <div className="fixed inset-0 lg:static lg:h-full lg:w-full">
            <Skeleton variant="rectangular" width="100%" height={64} />
            <Skeleton variant="text" width="60%" />
            <Skeleton variant="text" width="80%" />
            <Box sx={{ mt: 4 }}>
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton key={index} variant="rectangular" width="100%" height={40} />
              ))}
            </Box>
          </div>
        </header>
        <main className="bg-[#F9F9F9] flex-1 p-4 lg:p-6 text-black">
          <div className="bg-white-dark text-black-dark p-4">
            <Skeleton variant="rectangular" width="100%" height={40} />
            <Skeleton variant="rectangular" width="100%" height={40} />
            <Skeleton variant="rectangular" width="100%" height={40} />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen lg:flex-row bg-white">
      <Header />
      <main className="bg-[#F9F9F9] flex-1 p-4 lg:p-6 text-black">
        <div className="bg-white-dark text-black-dark p-4">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;