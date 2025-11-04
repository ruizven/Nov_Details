// PASO 1: Pega tu URL de Apps Script (la 100% NUEVA que acabas de copiar)
const MI_BUZON_URL = "https://script.google.com/macros/s/AKfycbzRzTElyYlEyx9HZcalJeK8fvAS7llzer7ucsDMVkzz89KRSpETp1udfdE9GkAaxPvm/exec";

// ----- NO CAMBIES NADA DEBAJO DE ESTA LÍNEA -----

import React, { useState } from 'react';

// Definición de las líneas y máquinas
const machinesL1 = ["DEK", "TOPAZ X", "MG1", "MG8", "OVEN REFLOW", "AOI", "CONVEYOR"];
const machinesL2 = ["DEK", "TOPAZ X", "TOPAZ XII", "MG5", "OVEN REFLOW", "AOI", "CONVEYOR"];

const failTypes = [
  { icon: '⚠️', label: 'PROCESS FAILURE' },
  { icon: '🔧', label: 'MECHANICAL FAILURE' },
  { icon: '💻', label: 'PROGRAM CREATION' }
];

// Creación del estado inicial
const initialMachineStates = {};
[
  { linea: 'LINE 1', machines: machinesL1 },
  { linea: 'LINE 2', machines: machinesL2 }
].forEach(({ linea, machines }) => {
  machines.forEach((m, index) => {
    const id = `${linea}-${m}-${index}`;
    initialMachineStates[id] = { status: 'normal', currentFailureId: null, name: m, linea };
  });
});

// --- Estilos CSS (No cambian, solo añadí "textarea") ---
const styles = {
  // ... (Todos tus estilos anteriores de 'container' a 'closeButton' van aquí) ...
  // (Pega todos tus estilos aquí para ahorrar espacio)
  container: { minHeight: '100vh', backgroundColor: '#f4f4f5', color: '#18181b', padding: '24px', fontFamily: 'sans-serif', width: '100vw', boxSizing: 'border-box' },
  header: { fontSize: '2rem', fontWeight: 'bold', marginBottom: '24px', textAlign: 'center' },
  lineContainer: { marginBottom: '80px' },
  lineHeader: { fontSize: '1.5rem', fontWeight: '600', marginBottom: '16px', textAlign: 'center' },
  machinesFlex: { display: 'flex', gap: '16px', flexWrap: 'wrap' },
  machineButton: { border: '1px solid #d4d4d8', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', cursor: 'pointer', fontWeight: '500', fontSize: '1rem', flexGrow: 1, flexBasis: '150px', textAlign: 'center' },
  popupOverlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0, 0, 0, 0.5)', zIndex: 10 },
  popupContent: { backgroundColor: 'white', padding: '32px', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', minWidth: '300px' },
  popupHeader: { fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '16px', textAlign: 'center' },
  failButton: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minWidth: '250px', gap: '8px', border: '1px solid #d4d4d8', borderRadius: '8px', padding: '16px', marginBottom: '10px', cursor: 'pointer', backgroundColor: 'white', textAlign: 'center', color: '#000000', fontSize: '1rem' },
  closeButton: { marginTop: '24px', color: '#71717a', cursor: 'pointer', backgroundColor: 'transparent', border: 'none', fontSize: '1rem', width: '100%', textAlign: 'center' },
  
  // --- ¡NUEVOS ESTILOS PARA EL POPUP DE DETALLES! ---
  textarea: {
    width: '100%',
    minHeight: '100px',
    border: '1px solid #d4d4d8',
    borderRadius: '8px',
    padding: '8px',
    fontSize: '0.9rem',
    fontFamily: 'sans-serif',
  },
  saveButton: {
    width: '100%',
    backgroundColor: '#22c55e', // Verde
    color: 'white',
    padding: '12px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '1rem',
    fontWeight: 'bold',
    marginTop: '16px',
  }
};
// --- FIN DE ESTILOS ---


export default function SMTLayout() {
  const [popupMachine, setPopupMachine] = useState(null); // Popup de "Reportar Falla"
  const [machineStates, setMachineStates] = useState(initialMachineStates);
  const [isSending, setIsSending] = useState(false);

  // --- ¡NUEVOS ESTADOS PARA EL POPUP DE DETALLES! ---
  const [detailsPopupOpen, setDetailsPopupOpen] = useState(false); // ¿Está abierto el popup de detalles?
  const [failureDetails, setFailureDetails] = useState(""); // El texto que el usuario escribe
  const [closingMachineId, setClosingMachineId] = useState(null); // Qué máquina estamos cerrando
  // --- FIN DE NUEVOS ESTADOS ---


  // =================================================================
  // --- ¡CAMBIO 1: handleMachineClick! ---
  // --- Ahora solo ABRE el popup de detalles si está rojo ---
  // =================================================================
  const handleMachineClick = (linea, maquina, index) => {
    const id = `${linea}-${maquina}-${index}`;
    const machine = machineStates[id];

    if (machine.status === 'normal') {
      // 1. SI ESTÁ VERDE: Abre el popup para reportar una falla (como antes)
      setPopupMachine(id);
    } else {
      // 2. SI ESTÁ ROJO: Guarda el ID y ABRE EL POPUP DE DETALLES
      setClosingMachineId(id); // Guarda qué máquina estamos cerrando
      setDetailsPopupOpen(true); // Abre el nuevo popup
    }
  };
  // =================================================================
  // --- FIN DE handleMachineClick ---
  // =================================================================

  // =================================================================
  // --- ¡NUEVA FUNCIÓN! handleDetailsSubmit ---
  // --- Se llama al guardar los detalles de la falla cerrada ---
  // =================================================================
  const handleDetailsSubmit = () => {
    if (!closingMachineId) return; // No debería pasar, pero por si acaso

    const machine = machineStates[closingMachineId];
    const failureIdToClose = machine.currentFailureId;

    // Si no hay ticket (raro), simplemente resetea
    if (!failureIdToClose) {
       setMachineStates(prev => ({ ...prev, [closingMachineId]: { ...prev[closingMachineId], status: 'normal', currentFailureId: null } }));
       handleDetailsPopupClose();
       return;
    }

    const eventPayload = {
      failureId: failureIdToClose,    // El ID del ticket
      accion: "END",                  // La acción de cerrar
      details: failureDetails         // ¡Los nuevos detalles!
    };

    // 1. Reseteamos el estado visual a verde INMEDIATAMENTE
    setMachineStates(prev => ({
      ...prev,
      [closingMachineId]: {
        ...prev[closingMachineId],
        status: 'normal',
        currentFailureId: null // Limpiamos el ticket
      }
    }));
    
    // 2. Cerramos el popup
    handleDetailsPopupClose();

    // 3. Enviamos el reporte de "END" (con detalles) a Google Sheets
    fetch(MI_BUZON_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventPayload)
    })
    .catch(error => {
      console.warn('Reporte de "END" (con detalles) enviado (modo no-cors).', error);
    });
  };
  
  // ¡NUEVA FUNCIÓN! Para cerrar el popup de detalles
  const handleDetailsPopupClose = () => {
    setDetailsPopupOpen(false);
    setFailureDetails(""); // Limpia el texto
    setClosingMachineId(null);
  };
  // =================================================================
  // --- FIN DE NUEVAS FUNCIONES ---
  // =================================================================


  // =================================================================
  // --- handleFailSelection (para iniciar fallas) - Sin Cambios ---
  // =================================================================
  const handleFailSelection = (machineId, failType) => {
    setIsSending(true);
    const failureId = `${machineId}-${new Date().getTime()}`;

    const eventPayload = {
      failureId: failureId,
      linea: machineStates[machineId].linea,
      maquina: machineStates[machineId].name,
      tipo_falla: failType.label,
      accion: "START"
    };

    setMachineStates(prev => ({
      ...prev,
      [machineId]: {
        ...prev[machineId],
        status: 'alert',
        currentFailureId: failureId 
      }
    }));
    
    setPopupMachine(null);
    setIsSending(false);

    fetch(MI_BUZON_URL, {
      method: 'POST',
      mode: 'no-cors', 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventPayload)
    })
    .catch(error => {
      console.warn('Reporte de "START" enviado (modo no-cors).', error);
    });
  };
  // =================================================================
  // --- FIN DE handleFailSelection ---
  // =================================================================

  const handleClosePopup = () => setPopupMachine(null);

  const getButtonStyles = (status) => {
    if (status === 'alert') return { ...styles.machineButton, backgroundColor: '#ef4444', color: 'white' };
    if (status === 'normal') return { ...styles.machineButton, backgroundColor: '#22c55e', color: 'white' };
    return { ...styles.machineButton, backgroundColor: 'white', color: 'black' };
  };

  const renderLine = (lineName, machines) => (
    <div style={styles.lineContainer}>
      <h2 style={styles.lineHeader}>{lineName}</h2>
      <div style={styles.machinesFlex}>
        {machines.map((m, index) => {
          const id = `${lineName}-${m}-${index}`;
          return (
            <button
              key={id}
              style={getButtonStyles(machineStates[id].status)}
              onClick={() => handleMachineClick(lineName, m, index)}
            >
              {m}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div style={styles.container}>
      <h1 style={styles.header}>SMT PRODUCTION PANEL</h1>

      {renderLine('LINE 1', machinesL1)}
      {renderLine('LINE 2', machinesL2)}

      {/* POPUP 1: REPORTAR NUEVA FALLA (Sin cambios) */}
      {popupMachine && (
        <div style={styles.popupOverlay}>
          <div style={styles.popupContent}>
            <h3 style={styles.popupHeader}>{machineStates[popupMachine].name}</h3>
            <div>
              {failTypes.map((f) => (
                <button
                  key={f.label}
                  style={styles.failButton}
                  onClick={() => handleFailSelection(popupMachine, f)}
                  disabled={isSending}
                >
                  <span style={{ fontSize: '1.5rem', marginRight: '8px' }}>{f.icon}</span>
                  <span>{f.label}</span>
                </button>
              ))}
            </div>

            {isSending ? (
              <div style={{ marginTop: '20px', color: '#3b82f6' }}>SENDING REPORT...</div>
            ) : (
              <button style={styles.closeButton} onClick={handleClosePopup}>
                CLOSE
              </button>
            )}
          </div>
        </div>
      )}
      
      {/* ============================================== */}
      {/* --- ¡NUEVO POPUP! AÑADIR DETALLES AL CERRAR --- */}
      {/* ============================================== */}
      {detailsPopupOpen && (
        <div style={styles.popupOverlay}>
          <div style={styles.popupContent}>
            <h3 style={styles.popupHeader}>
              Añadir detalles para {closingMachineId ? machineStates[closingMachineId].name : ''}
            </h3>
            <p style={{marginBottom: '10px', fontSize: '0.9rem', color: '#555'}}>
              Describe la acción correctiva:
            </p>
            <textarea
              style={styles.textarea}
              value={failureDetails}
              onChange={(e) => setFailureDetails(e.target.value)}
              placeholder="Ej: Se reemplazó el sensor de paro..."
            />
            <button style={styles.saveButton} onClick={handleDetailsSubmit}>
              Guardar y Cerrar Falla
            </button>
            <button style={styles.closeButton} onClick={handleDetailsPopupClose}>
              Cancelar
            </button>
          </div>
        </div>
      )}

    </div>
  );
}