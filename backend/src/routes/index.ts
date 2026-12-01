import {Router } from "express";
import adminRoutes from "./admin.routes";
import eventosRouter from "./eventos.routes";
import AlbumRouter from "./Album.routes";
import fotosRoute from "./Fotos.routes";
import uploadRoute from "./Upload.routes";
import patrocinadorRoutes from "./Patrocinador.routes";
import patrocinadorPJRoutes from "./PatrocinadorPJ.routes";
import informacoesRoutes from "./Informacoes.routes";
import AcaoRouter from "./Acao.routes";
import depoimentoRouter from "./Depoimento.routes";



const routes = Router()
routes.use("/admin", adminRoutes)
routes.use("/eventos", eventosRouter)
routes.use("/album", AlbumRouter)
routes.use("/fotos",fotosRoute)
routes.use("/upload", uploadRoute)
routes.use("/patrocinadores", patrocinadorRoutes)
routes.use("/patrocinadores-pj", patrocinadorPJRoutes)
routes.use("/informacoes", informacoesRoutes)
routes.use("/acoes",AcaoRouter )
routes.use("/depoimentos",depoimentoRouter)




export default routes
