import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import ArrowLeftIcon from '../BasicUIComponents/ArrowLeftIcon';
import FoliumSmallLogo from '../BasicUIComponents/FoliumSmallLogo';
import FoliumLandingBackground from '../FoliumLandingComponents/FoliumLandingBackground';

export default function AuthLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLandingButtonClick = () => navigate("/");

  return (
    <div className="relative flex flex-col min-h-screen font-sans bg-background">
      {/* Fondo decorativo (mismo estilo que la landing) */}
      <FoliumLandingBackground />

      {/* Botón para volver a la landing */}
      <div className="relative z-10 p-6">
        <button
          onClick={handleLandingButtonClick}
          className="flex items-center gap-3 bg-surface-container-low p-3 rounded-lg border border-outline-variant/30 cursor-pointer hover:bg-surface-container transition-colors"
        >
          <div className="w-5 h-10 rounded flex items-center justify-center text-on-surface">
            <ArrowLeftIcon />
          </div>
          <div className="w-10 h-10 bg-primary-container rounded flex items-center justify-center text-on-primary-container">
            <FoliumSmallLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="text-start text-title-lg font-serif leading-none tracking-wide text-on-surface">
              folium
            </h1>
            <span className="text-start text-[10px] font-bold tracking-widest text-on-surface-variant uppercase mt-1">
              Biblioteca Digital
            </span>
          </div>
        </button>
      </div>

      {/* Área del Formulario Centrada */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-gutter pb-12 overflow-y-auto">
        
        {/* The 'key' forces the fade-in animation to replay when the URL changes */}
        <div key={location.pathname} className="animate-fade-in w-full flex justify-center">
          <Outlet context={{ username, password, setUsername, setPassword }} />
        </div>

      </div>
    </div>
  );
}
