import { FolderKanban } from 'lucide-react';

export default function ProyectosAnio() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Proyectos del Año</h1>
        <p className="text-sm text-slate-500 mt-0.5">Clasificados por año a partir de 2027</p>
      </div>
      <div className="card py-16 text-center">
        <div className="w-16 h-16 bg-primary-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <FolderKanban size={32} className="text-primary-400" />
        </div>
        <h3 className="font-bold text-slate-700 text-lg mb-2">En Desarrollo</h3>
        <p className="text-slate-400 text-sm max-w-xs mx-auto">
          Este módulo estará disponible próximamente. Aquí podrás registrar y clasificar los proyectos anuales de la iglesia.
        </p>
      </div>
    </div>
  );
}
