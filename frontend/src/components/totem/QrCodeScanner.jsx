import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Camera } from 'lucide-react';

export default function QrCodeScanner({ onScanSuccess, onScanFailure, onClose, inline = false }) {
  const [cameraError, setCameraError] = useState(null);
  const html5QrcodeInstance = useRef(null);
  const activeStreamsRef = useRef([]);

  const stopScanner = async () => {
    // 1. Tenta desligar pela biblioteca do scanner
    if (html5QrcodeInstance.current && html5QrcodeInstance.current.isScanning) {
      try {
        await html5QrcodeInstance.current.stop();
      } catch (err) {
        console.error("Erro ao parar a câmera do QR Code pela biblioteca:", err);
      }
    }

    // 2. Garantia extra de hardware: desliga fisicamente os tracks de mídia dos streams capturados
    try {
      activeStreamsRef.current.forEach(stream => {
        if (stream && stream.getTracks) {
          stream.getTracks().forEach(track => {
            track.stop();
            console.log("Track de mídia parada fisicamente:", track.label);
          });
        }
      });
      activeStreamsRef.current = [];
    } catch (e) {
      console.warn("Erro ao liberar manualmente os canais de câmera:", e);
    }
  };

  useEffect(() => {
    let isMounted = true;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError("Acesso à câmera indisponível. Em conexões locais sem criptografia (HTTP), os navegadores modernos bloqueiam o acesso à câmera por padrão.");
      return;
    }

    // Monkey patch temporário do getUserMedia para capturar os streams gerados pela biblioteca
    const originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async function(constraints) {
      try {
        const stream = await originalGetUserMedia(constraints);
        activeStreamsRef.current.push(stream);
        return stream;
      } catch (err) {
        throw err;
      }
    };

    // Timer para garantir que o elemento <video> inserido pela biblioteca
    // tenha muted, playsinline e autoplay para forçar a renderização em qualquer navegador
    const playCheckInterval = setInterval(() => {
      if (!isMounted) return;
      const videoElement = document.querySelector("#qr-reader video");
      if (videoElement) {
        if (videoElement.srcObject && !activeStreamsRef.current.includes(videoElement.srcObject)) {
          activeStreamsRef.current.push(videoElement.srcObject);
        }
        if (!videoElement.hasAttribute("playsinline")) {
          videoElement.setAttribute("playsinline", "true");
        }
        if (!videoElement.hasAttribute("muted")) {
          videoElement.muted = true;
          videoElement.setAttribute("muted", "true");
        }
        if (videoElement.paused) {
          videoElement.play().catch(err => {
            console.warn("Falha ao forçar play no stream de vídeo:", err);
          });
        }
      }
    }, 250);

    const startScanner = async () => {
      try {
        const html5Qrcode = new Html5Qrcode("qr-reader");
        html5QrcodeInstance.current = html5Qrcode;

        // Obtenção inteligente das câmeras para evitar constraints estritas bloqueadas
        let cameraSpec = { facingMode: "user" };
        let deviceIdConstraint = undefined;
        try {
          const devices = await Html5Qrcode.getCameras();
          if (devices && devices.length > 0) {
            // Tenta priorizar câmera frontal, do usuário ou padrão de webcam USB
            const frontDevice = devices.find(d => 
              d.label.toLowerCase().includes("front") || 
              d.label.toLowerCase().includes("frontal") || 
              d.label.toLowerCase().includes("user") || 
              d.label.toLowerCase().includes("webcam") ||
              d.label.toLowerCase().includes("integrated")
            );
            if (frontDevice) {
              cameraSpec = frontDevice.id;
              deviceIdConstraint = { exact: frontDevice.id };
            } else {
              cameraSpec = devices[0].id;
              deviceIdConstraint = { exact: devices[0].id };
            }
          }
        } catch (e) {
          console.warn("Erro ao enumerar dispositivos de câmera, usando fallback:", e);
        }

        // Calcula qrbox responsiva (75% do container) para maximizar área de leitura
        const readerEl = document.getElementById("qr-reader");
        const readerWidth = readerEl ? readerEl.offsetWidth : 280;
        const readerHeight = readerEl ? readerEl.offsetHeight : 280;
        const qrboxSize = Math.floor(Math.min(readerWidth, readerHeight) * 0.85);

        const config = { 
          fps: 30, 
          qrbox: { width: Math.max(qrboxSize, 200), height: Math.max(qrboxSize, 200) },
          formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ],
          disableFlip: false,
          aspectRatio: 1.0,
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true
          },
          videoConstraints: {
            width: { min: 320, ideal: 1280, max: 1920 },
            height: { min: 240, ideal: 720, max: 1080 },
            deviceId: deviceIdConstraint,
            facingMode: deviceIdConstraint ? undefined : "user"
          }
        };

        // Inicia o scanner
        await html5Qrcode.start(
          cameraSpec,
          config,
          async (decodedText) => {
            if (isMounted) {
              await stopScanner();
              
              let cleanToken = decodedText;
              if (cleanToken) {
                // 1. Limpa espaços em branco e quebras de linha
                cleanToken = cleanToken.trim().replace(/[\r\n]/g, "");

                // 2. Se for uma URL completa, extrai o token
                try {
                  if (cleanToken.startsWith("http://") || cleanToken.startsWith("https://")) {
                    const url = new URL(cleanToken);
                    const tokenParam = url.searchParams.get("token") || url.searchParams.get("code") || url.searchParams.get("id");
                    if (tokenParam) {
                      cleanToken = tokenParam;
                    } else {
                      const pathParts = url.pathname.split("/").filter(Boolean);
                      if (pathParts.length > 0) {
                        cleanToken = pathParts[pathParts.length - 1];
                      }
                    }
                  }
                } catch (urlErr) {
                  console.warn("Erro ao extrair token da URL do QR Code:", urlErr);
                }

                // 3. Se contiver a hash hexadecimal de 32 caracteres do token, extrai apenas ela
                const hexMatch = cleanToken.match(/([a-fA-F0-9]{32})/);
                if (hexMatch) {
                  cleanToken = hexMatch[1];
                }
              }

              if (onScanSuccess) onScanSuccess(cleanToken);
            }
          },
          (errorMessage) => {
            if (isMounted && onScanFailure) onScanFailure(errorMessage);
          }
        );

        if (!isMounted) {
          await stopScanner();
        }
      } catch (err) {
        console.error("Erro ao iniciar a câmera do QR Code:", err);
      }
    };

    startScanner();

    // Cleanup ao desmontar
    return () => {
      isMounted = false;
      clearInterval(playCheckInterval);
      navigator.mediaDevices.getUserMedia = originalGetUserMedia;
      stopScanner();
    };
  }, []);

  const scannerContent = (
    <>
      {cameraError ? (
        <div className="flex flex-col items-center justify-center p-4 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl min-h-[220px] text-center gap-2.5">
          <span className="text-rose-500 font-bold text-xs uppercase tracking-wider">Câmera Bloqueada</span>
          <p className="text-[11px] text-slate-500 leading-normal px-2">
            {cameraError}
          </p>
          <div className="mt-1 text-[9px] text-slate-500 font-bold leading-normal text-left bg-white p-3 border border-slate-100 rounded-xl max-w-full overflow-x-auto">
            <strong>Como liberar no Chrome do Tablet:</strong><br/>
            1. Acesse <code>chrome://flags</code> no tablet<br/>
            2. Busque por <em>"Insecure origins treated as secure"</em><br/>
            3. Ative (Enabled) e adicione:<br/>
            <code className="text-appBlue">http://192.168.226.22</code><br/>
            4. Reinicie o navegador do tablet.
          </div>
        </div>
      ) : (
        <>
          <div className="relative rounded-2xl overflow-hidden border-4 border-slate-100 shadow-inner bg-slate-900 aspect-square w-full max-w-[320px] mx-auto">
            <div id="qr-reader" className="w-full h-full object-cover"></div>
            
            {/* Overlay de guia visual (Scanner square) */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-[180px] h-[180px] border border-dashed border-orange-500/80 rounded-xl animate-pulse relative">
                {/* Cantoneiras estilizadas do scanner */}
                <div className="absolute -top-1.5 -left-1.5 w-5 h-5 border-t-4 border-l-4 border-appBlue rounded-tl"></div>
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 border-t-4 border-r-4 border-appBlue rounded-tr"></div>
                <div className="absolute -bottom-1.5 -left-1.5 w-5 h-5 border-b-4 border-l-4 border-appBlue rounded-bl"></div>
                <div className="absolute -bottom-1.5 -right-1.5 w-5 h-5 border-b-4 border-r-4 border-appBlue rounded-br"></div>
                
                {/* Linha vermelha de varredura (Laser effect) */}
                <div className="absolute left-0 right-0 h-0.5 bg-rose-500 shadow-md shadow-rose-400 animate-[scan_2.5s_ease-in-out_infinite] top-0"></div>
              </div>
            </div>
          </div>

          {/* Mensagem de status da câmera */}
          <div className="mt-5 text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center justify-center gap-1.5">
            <span className="w-2 h-2 bg-appGreen rounded-full animate-ping"></span>
            Câmera ativa
          </div>
        </>
      )}
    </>
  );

  if (inline) {
    return (
      <div className="w-full flex flex-col items-center">
        {scannerContent}
        <style>{`
          #qr-reader {
            width: 100% !important;
            height: 100% !important;
            border: none !important;
            background: #0f172a !important;
            position: relative !important;
          }
          #qr-reader > div {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
          }
          #qr-reader video {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            object-fit: cover !important;
            border-radius: 16px !important;
          }
          #qr-reader__dashboard, 
          #qr-reader__status_span, 
          #qr-reader img, 
          #qr-reader a,
          #qr-shaded-region {
            display: none !important;
          }
          @keyframes scan {
            0%, 100% { top: 0%; }
            50% { top: 100%; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-955/75 backdrop-blur-md p-6">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 text-center shadow-2xl relative animate-scale-up overflow-hidden">
        
        {/* Botão de Fechar */}
        <button
          onClick={() => {
            stopScanner().then(() => {
              if (onClose) onClose();
            });
          }}
          className="absolute right-5 top-5 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 border border-slate-200 active:scale-95 transition-all z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center gap-1.5 mb-6">
          <div className="w-12 h-12 bg-appBlue/10 rounded-full flex items-center justify-center text-appBlue mb-2">
            <Camera className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black text-slate-800">Escaneando Crachá</h3>
          <p className="text-xs text-slate-650 max-w-[280px] font-bold">
            Aponte o QR Code do crachá para a câmera.
          </p>
        </div>

        {/* Conteúdo do Scanner */}
        {scannerContent}

      </div>
      
      {/* Estilo CSS customizado inline para cobrir todas as tags geradas pela html5-qrcode */}
      <style>{`
        #qr-reader {
          width: 100% !important;
          height: 100% !important;
          border: none !important;
          background: #0f172a !important;
          position: relative !important;
        }
        #qr-reader > div {
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          width: 100% !important;
          height: 100% !important;
        }
        #qr-reader video {
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          border-radius: 16px !important;
        }
        #qr-reader__dashboard, 
        #qr-reader__status_span, 
        #qr-reader img, 
        #qr-reader a,
        #qr-shaded-region {
          display: none !important;
        }
        @keyframes scan {
          0%, 100% { top: 0%; }
          50% { top: 100%; }
        }
      `}</style>
    </div>
  );
}
