import { useEffect } from 'react';

const ChatBot = () => {
  const loadScript = (src) => {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    // Dirección del archivo de configuración del bot en Botpress. Sin ella, la página funciona sin chat.
    const configuracion = process.env.REACT_APP_BOTPRESS_CONFIG;
    if (!configuracion) return;
    loadScript('https://cdn.botpress.cloud/webchat/v2/inject.js')
      .then(() => loadScript(configuracion))
      .catch((error) => console.error('Error loading Botpress scripts:', error));
  }, []);

};

export default ChatBot;
