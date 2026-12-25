// Llena la base con materias, horarios, noticias y productos inventados.
// Borra lo que haya, así que solo corre en una base local.
import dotenv from "dotenv";
import fs from "fs";
import mongoose from "mongoose";
import path from "path";
import Area from "../models/Area";
import Comment from "../models/Comment";
import FormaPago from "../models/formaPago";
import Docente from "../models/Docentes";
import Post from "../models/Post";
import PostCategories from "../models/PostCategories";
import ProductCategories from "../models/productCategories";
import Product from "../models/Productos";
import Schedule from "../models/Schedule";
import Subject from "../models/Subject";
import User from "../models/User";
import carrera from "./carrera.json";

dotenv.config();
const url = process.env.DB_URI || "";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  console.error("Este script solo corre contra una base local (127.0.0.1 o localhost).");
  process.exit(1);
}

const parrafo = (text) => ({ type: "paragraph", content: [{ type: "text", text }] });

const cargar = async () => {
  const origen = path.join(__dirname, "imagenes");
  const destino = path.join(__dirname, "../uploads");
  fs.cpSync(origen, destino, { recursive: true });

  await mongoose.connect(url);
  const modelos = [Area, Comment, Docente, FormaPago, Post, PostCategories, ProductCategories, Product, Schedule, Subject, User];
  await Promise.all(modelos.map((m) => m.deleteMany({})));

  const admin = await User.create({ name: "Admin de ejemplo", sexo: "Femenino", email: "admin@example.com", password: "psico2024", verified: true, admin: true });
  const alumna = await User.create({ name: "Estudiante de ejemplo", sexo: "Masculino", email: "estudiante@example.com", password: "psico2024", verified: true });

  const docentes = {};
  for (const [i, d] of carrera.docentes.entries()) {
    docentes[d.nombre] = await Docente.create({
      nombre: d.nombre, bio: `Trabaja en ${d.tema.toLowerCase()}. Persona inventada.`, email: `docente${i + 1}@example.com`,
      foto: "/uploads/persona.png", departamento: "Psicopedagogía", añoInicio: 2015 + i, cursos: [d.tema],
    });
  }

  for (const m of carrera.materias) {
    const horarios = await Schedule.create(m.paralelos.map((p) => ({
      classDetails: p.clases.map((c) => ({ day: c.dia, startTime: c.inicio, endTime: c.fin, classroom: p.aula })),
      teacher: docentes[p.docente]._id, parallel: p.letra, academicPeriod: "1-2024", vigente: true,
      startDate: "2024-02-05", endDate: "2024-06-28",
    })));
    await Subject.create({
      name: m.nombre, abbreviation: m.nombre.split(" ").filter((x) => x.length > 2).map((x) => x[0]).join("").toUpperCase(),
      requirement: m.requisito || "Ninguno", description: m.texto, body: `${m.nombre}: ${m.texto}`, area: m.area, semester: String(m.semestre),
      cycle: m.semestre < 5 ? "Básico" : "Profesional", credits: m.creditos, workload: m.creditos * 16, tags: [m.area],
      schedules: horarios.map((h) => h._id), teachers: [], justification: m.texto, competencies: [m.texto], optativa: m.optativa, user: admin._id,
    });
  }

  const categorias = {};
  for (const [clave, a] of Object.entries(carrera.areas)) {
    categorias[clave] = await PostCategories.create({ title: a.nombre });
    await Area.create({
      title: `Área ${a.nombre.toLowerCase()}`, description: a.texto, image: `${clave}.jpg`,
      items: [{ title: a.lema, description: a.donde, youtubeLink: "https://www.youtube.com/watch?v=OUd-tTZWBNw", order: 1 }],
    });
  }

  for (const n of carrera.noticias) {
    const post = await Post.create({
      title: n.titulo, caption: n.resumen, slug: n.slug, body: { type: "doc", content: n.parrafos.map(parrafo) },
      photo: `${categorias[n.area] ? n.area : "ejemplo"}.jpg`, user: admin._id, tags: [n.area], categories: categorias[n.area] ? [categorias[n.area]._id] : [],
    });
    if (n === carrera.noticias[0]) {
      await Comment.create({ user: alumna._id, desc: "¡Qué buena idea! ¿Se repite el próximo semestre?", post: post._id, check: true });
    }
  }

  const tienda = await ProductCategories.create({ title: "Pulpi", name: "Pulpi" });
  await Product.create(carrera.productos.map((p) => ({
    name: p.nombre, price: String(p.precio), description: p.texto, stock: 20, categories: [tienda._id], imageUrl: [`/uploads/${p.imagen}`],
  })));

  await FormaPago.create({ name: "Pago de ejemplo", imageUrl: "/uploads/ejemplo.jpg" });

  console.log("Listo. Entra con admin@example.com o estudiante@example.com; la contraseña es psico2024.");
  await mongoose.disconnect();
};

cargar().catch((e) => { console.error(e); process.exit(1); });
