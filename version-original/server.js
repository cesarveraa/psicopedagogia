import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import path from "path";
import connectDB from "./config/db";
import {
  errorResponserHandler,
  invalidPathHandler,
} from "./middleware/errorHandler";
import Page from './models/Page';

// Routes
import aboutRoutes from "./routes/aboutRoutes";
import bookCategoriesRoutes from "./routes/bookCategoriesRoutes"; // Añadido ruta para book categories
import bookRoutes from "./routes/bookRoutes"; // Añadido ruta para books
import commentRoutes from "./routes/commentRoutes";
import contactUsRoutes from "./routes/contactRoutes";
import docenteRoutes from './routes/docenteRoutes';
import estudianteRoutes from "./routes/estudianteRoutes";
import homePageRoutes from "./routes/homePageRoutes";
import postCategoriesRoutes from "./routes/postCategoriesRoutes";
import postRoutes from "./routes/postRoutes";
import postgradoCurso from "./routes/postgradoCurso";
import scheduleRoutes from './routes/scheduleRoutes';
import subjectRoutes from "./routes/subjectRoutes";
import universityRoutes from "./routes/universityRoutes";
import userRoutes from "./routes/userRoutes";
import sceRoutes from "./routes/sceRoutes";
import zaRoutes from "./routes/zaRoutes";
import productRouter from "./routes/productoRoutes";
import productCategoriesRouter from "./routes/productCategoryRouter";
import formaPagoRouter from "./routes/formaPagoRoutes";
import orderRoutes from "./routes/orderRoutes";
import areaRoutes from "./routes/areaRoutes";
import dashboardRoutes from './routes/dashboardRoutes';
import pulpiComentariosRouter from './routes/pulpiComentariosRouter';
import { initializeAboutUs, initializeContactUs, initializeHomePage, initializeProducts, initializeSCE, initializeZA, initializeProductCategories, initializeDashboard, initializePulpiComentarios } from './utils/initializers';

dotenv.config();
connectDB().then(() => {
  initializeAboutUs();
  initializeContactUs();
  initializeHomePage();
  initializeSCE();
  initializeZA();
  initializeProducts();
  initializeProductCategories();
  initializeDashboard();
  initializePulpiComentarios();
  console.log('Database connected successfully.');
});
const app = express();
app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  res.send("Server is running...");
});

app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/post-categories", postCategoriesRoutes);
app.use("/api/about", aboutRoutes);
app.use("/api/homepage", homePageRoutes);
app.use("/api/contact", contactUsRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/universities", universityRoutes);
app.use("/api/docente", docenteRoutes);
app.use("/api/estudiantes", estudianteRoutes);
app.use("/api/postgradoCurso", postgradoCurso);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/sce', sceRoutes);
app.use('/api/za', zaRoutes);
app.use("/api/books", bookRoutes); // Añadido ruta para books
app.use("/api/book-categories", bookCategoriesRoutes); // Añadido ruta para book categories
app.use('/api/products', productRouter);
app.use('/api/products/categories', productCategoriesRouter);
app.use('/api/formaPago', formaPagoRouter);
app.use('/api/order', orderRoutes);
app.use('/api/areas',areaRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/pulpi', pulpiComentariosRouter);

// static assets
app.use("/uploads", express.static(path.join(__dirname, "/uploads")));

app.use(invalidPathHandler);
app.use(errorResponserHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));