import React, { useState, useEffect, useRef } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import {
  Wifi,
  WifiOff,
  ArrowUp,
  ArrowDown,
  RotateCw,
  RotateCcw,
  Square,
} from "lucide-react";

export default function RobotActions() {
  const [connected, setConnected] = useState(false);
  const [currentAction, setCurrentAction] = useState(null);
  const [motorHistory, setMotorHistory] = useState([]);
  const [actionHistory, setActionHistory] = useState([]);
  const wsRef = useRef(null);
  const maxDataPoints = 60;

  const determineAction = (leftMotor, rightMotor) => {
    const tolerance = 10; // Tolerancia para considerar valores similares

    if (Math.abs(leftMotor) < tolerance && Math.abs(rightMotor) < tolerance) {
      return {
        type: "stopped",
        label: "Detenido",
        icon: "stop",
        color: "bg-gray-500",
      };
    }

    if (leftMotor > 0 && rightMotor > 0) {
      if (Math.abs(leftMotor - rightMotor) < tolerance) {
        return {
          type: "forward",
          label: "Adelante",
          icon: "forward",
          color: "bg-green-500",
        };
      }
      if (leftMotor > rightMotor) {
        return {
          type: "right",
          label: "Giro Derecha",
          icon: "right",
          color: "bg-blue-500",
        };
      }
      if (rightMotor > leftMotor) {
        return {
          type: "left",
          label: "Giro Izquierda",
          icon: "left",
          color: "bg-purple-500",
        };
      }
    }

    if (leftMotor < 0 && rightMotor < 0) {
      if (Math.abs(leftMotor - rightMotor) < tolerance) {
        return {
          type: "backward",
          label: "Retroceso",
          icon: "backward",
          color: "bg-red-500",
        };
      }
      if (Math.abs(leftMotor) > Math.abs(rightMotor)) {
        return {
          type: "right_back",
          label: "Retro-Derecha",
          icon: "right",
          color: "bg-red-600",
        };
      }
      if (Math.abs(rightMotor) > Math.abs(leftMotor)) {
        return {
          type: "left_back",
          label: "Retro-Izquierda",
          icon: "left",
          color: "bg-red-600",
        };
      }
    }

    if (
      (leftMotor > 0 && rightMotor < 0) ||
      (leftMotor < 0 && rightMotor > 0)
    ) {
      if (Math.abs(leftMotor) > Math.abs(rightMotor)) {
        return {
          type: "pivot_right",
          label: "Giro en Lugar (Der)",
          icon: "right",
          color: "bg-yellow-500",
        };
      }
      return {
        type: "pivot_left",
        label: "Giro en Lugar (Izq)",
        icon: "left",
        color: "bg-yellow-500",
      };
    }

    return {
      type: "mixed",
      label: "Movimiento Mixto",
      icon: "forward",
      color: "bg-indigo-500",
    };
  };

  useEffect(() => {
    const ws = new WebSocket("ws://34.39.209.29:8000//ws/robot");

    ws.onopen = () => {
      setConnected(true);
      console.log("WebSocket Robot conectado");
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.action === "motor_control") {
          const leftMotor = data.left_motor || 0;
          const rightMotor = data.right_motor || 0;
          const action = determineAction(leftMotor, rightMotor);
          const timestamp = data.timestamp || Date.now() / 1000;

          setCurrentAction({
            ...action,
            leftMotor,
            rightMotor,
            source: data.source || "unknown",
            timestamp: new Date(timestamp * 1000).toLocaleTimeString(),
          });

          // Agregar al historial de motores
          setMotorHistory((prev) => {
            const newData = [
              ...prev,
              {
                time: new Date(timestamp * 1000).toLocaleTimeString(),
                leftMotor,
                rightMotor,
                timestamp,
              },
            ];
            return newData.length > maxDataPoints
              ? newData.slice(-maxDataPoints)
              : newData;
          });

          // Agregar al historial de acciones
          setActionHistory((prev) => {
            const newHistory = [
              {
                time: new Date(timestamp * 1000).toLocaleTimeString(),
                action: action.label,
                leftMotor,
                rightMotor,
                source: data.source || "unknown",
                timestamp,
              },
              ...prev,
            ];
            return newHistory.slice(0, 20); // Mantener últimas 20 acciones
          });
        }
      } catch (error) {
        console.error("Error procesando mensaje:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setConnected(false);
    };

    ws.onclose = () => {
      setConnected(false);
      console.log("WebSocket robot desconectado");
    };

    wsRef.current = ws;

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  const getActionIcon = (iconType) => {
    switch (iconType) {
      case "forward":
        return <ArrowUp className="w-12 h-12" />;
      case "backward":
        return <ArrowDown className="w-12 h-12" />;
      case "left":
        return <RotateCcw className="w-12 h-12" />;
      case "right":
        return <RotateCw className="w-12 h-12" />;
      case "stop":
        return <Square className="w-12 h-12" />;
      default:
        return <Square className="w-12 h-12" />;
    }
  };

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 overflow-auto rounded-lg">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                Control del Robot
              </h1>
              <p className="text-slate-400">
                Monitoreo en tiempo real de motores y acciones
              </p>
            </div>
            <div className="flex items-center gap-2">
              {connected ? (
                <div className="flex items-center gap-2 bg-green-500/20 px-4 py-2 rounded-lg">
                  <Wifi className="w-5 h-5 text-green-400 animate-pulse" />
                  <span className="text-green-400 font-semibold">
                    Conectado
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-red-500/20 px-4 py-2 rounded-lg">
                  <WifiOff className="w-5 h-5 text-red-400" />
                  <span className="text-red-400 font-semibold">
                    Desconectado
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Acción Actual Grande */}
        <div className="mb-8 rounded-xl p-8 border border-slate-700 bg-gradient-to-br from-slate-800 to-slate-700">
          <div className="text-center">
            <p className="text-slate-400 text-sm mb-4 uppercase tracking-widest">
              Acción Actual
            </p>

            {currentAction ? (
              <div className="space-y-6">
                <div
                  className={`inline-flex items-center justify-center w-24 h-24 rounded-full ${currentAction.color} text-white`}
                >
                  {getActionIcon(currentAction.icon)}
                </div>

                <div>
                  <h2 className="text-4xl font-bold text-white mb-2">
                    {currentAction.label}
                  </h2>
                  <p className="text-slate-400">{currentAction.timestamp}</p>
                </div>

                <div className="grid grid-cols-2 gap-6 max-w-md mx-auto">
                  <div className="bg-slate-700/50 rounded-lg p-4">
                    <p className="text-slate-400 text-sm mb-2">
                      Motor Izquierdo
                    </p>
                    <p
                      className={`text-2xl font-bold ${
                        currentAction.leftMotor > 0
                          ? "text-green-400"
                          : currentAction.leftMotor < 0
                          ? "text-red-400"
                          : "text-gray-400"
                      }`}
                    >
                      {currentAction.leftMotor}
                    </p>
                  </div>
                  <div className="bg-slate-700/50 rounded-lg p-4">
                    <p className="text-slate-400 text-sm mb-2">Motor Derecho</p>
                    <p
                      className={`text-2xl font-bold ${
                        currentAction.rightMotor > 0
                          ? "text-green-400"
                          : currentAction.rightMotor < 0
                          ? "text-red-400"
                          : "text-gray-400"
                      }`}
                    >
                      {currentAction.rightMotor}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-700/50 rounded-lg p-3 inline-block">
                  <p className="text-slate-400 text-sm">
                    Origen:{" "}
                    <span className="text-slate-200 font-semibold">
                      {currentAction.source}
                    </span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-slate-400">
                <p className="text-lg">Esperando datos...</p>
              </div>
            )}
          </div>
        </div>

        {/* Gráficas de Motores */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Motor Left vs Right */}
          <div className="rounded-xl p-6 border border-slate-700 bg-slate-800/50">
            <h3 className="text-lg font-bold text-white mb-4">
              Velocidad de Motores
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={motorHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis
                  dataKey="time"
                  stroke="#94a3b8"
                  style={{ fontSize: "12px" }}
                />
                <YAxis
                  stroke="#94a3b8"
                  style={{ fontSize: "12px" }}
                  domain={[-100, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "#fff" }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="leftMotor"
                  stroke="#3b82f6"
                  dot={false}
                  strokeWidth={2}
                  name="Motor Izquierdo"
                />
                <Line
                  type="monotone"
                  dataKey="rightMotor"
                  stroke="#ef4444"
                  dot={false}
                  strokeWidth={2}
                  name="Motor Derecho"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Motor Bar Chart */}
          <div className="rounded-xl p-6 border border-slate-700 bg-slate-800/50">
            <h3 className="text-lg font-bold text-white mb-4">
              Comparativa de Velocidades
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={motorHistory.slice(-15)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis
                  dataKey="time"
                  stroke="#94a3b8"
                  style={{ fontSize: "12px" }}
                />
                <YAxis
                  stroke="#94a3b8"
                  style={{ fontSize: "12px" }}
                  domain={[-100, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #475569",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "#fff" }}
                />
                <Legend />
                <Bar
                  dataKey="leftMotor"
                  fill="#3b82f6"
                  name="Motor Izquierdo"
                />
                <Bar dataKey="rightMotor" fill="#ef4444" name="Motor Derecho" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Historial de Acciones */}
        <div className="rounded-xl p-6 border border-slate-700 bg-slate-800/50">
          <h3 className="text-lg font-bold text-white mb-4">
            Historial de Acciones
          </h3>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {actionHistory.length > 0 ? (
              actionHistory.map((action, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between bg-slate-700/50 rounded-lg p-4 hover:bg-slate-700/70 transition-colors"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="text-sm font-mono text-slate-400 w-20">
                      {action.time}
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-semibold">
                        {action.action}
                      </p>
                      <p className="text-slate-400 text-sm">
                        L:{" "}
                        <span
                          className={
                            action.leftMotor > 0
                              ? "text-green-400"
                              : action.leftMotor < 0
                              ? "text-red-400"
                              : "text-gray-400"
                          }
                        >
                          {action.leftMotor}
                        </span>{" "}
                        | R:{" "}
                        <span
                          className={
                            action.rightMotor > 0
                              ? "text-green-400"
                              : action.rightMotor < 0
                              ? "text-red-400"
                              : "text-gray-400"
                          }
                        >
                          {action.rightMotor}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="inline-block bg-slate-600 text-slate-200 text-xs px-3 py-1 rounded-full">
                      {action.source}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-400">
                <p>No hay acciones registradas</p>
              </div>
            )}
          </div>
        </div>

        {/* Estadísticas */}
        <div className="mt-8 rounded-xl p-6 border border-slate-700 bg-slate-800/50">
          <h3 className="text-lg font-bold text-white mb-4">Estadísticas</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Total de Registros</p>
              <p className="text-2xl font-bold text-blue-400">
                {motorHistory.length}
              </p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Motor Izq. Promedio</p>
              <p className="text-2xl font-bold text-blue-400">
                {motorHistory.length > 0
                  ? (
                      motorHistory.reduce((sum, d) => sum + d.leftMotor, 0) /
                      motorHistory.length
                    ).toFixed(1)
                  : 0}
              </p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Motor Der. Promedio</p>
              <p className="text-2xl font-bold text-red-400">
                {motorHistory.length > 0
                  ? (
                      motorHistory.reduce((sum, d) => sum + d.rightMotor, 0) /
                      motorHistory.length
                    ).toFixed(1)
                  : 0}
              </p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Max Izquierdo</p>
              <p className="text-2xl font-bold text-green-400">
                {motorHistory.length > 0
                  ? Math.max(...motorHistory.map((d) => d.leftMotor))
                  : 0}
              </p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Max Derecho</p>
              <p className="text-2xl font-bold text-orange-400">
                {motorHistory.length > 0
                  ? Math.max(...motorHistory.map((d) => d.rightMotor))
                  : 0}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
