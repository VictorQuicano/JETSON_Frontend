import React, { useState, useEffect, useRef } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadarChart,
  Radar,
  ComposedChart,
  Area,
} from "recharts";
import {
  AlertTriangle,
  Activity,
  Gauge,
  TrendingUp,
  Clock,
  Wifi,
  Zap,
  Database,
} from "lucide-react";

const Sensors = () => {
  // Estados para los datos de sensores
  const [currentData, setCurrentData] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("Desconectado");
  const [isConnected, setIsConnected] = useState(false);

  // Referencias para el WebSocket
  const wsRef = useRef(null);

  // Máximo de datos históricos a mantener
  const MAX_HISTORICAL_DATA = 50;

  // Conectar al WebSocket
  const connectWebSocket = () => {
    try {
      setConnectionStatus("Conectando...");
      wsRef.current = new WebSocket("ws://34.39.209.29:8000//ws/dashboard");

      wsRef.current.onopen = () => {
        console.log("WebSocket conectado");
        setConnectionStatus("Conectado");
        setIsConnected(true);
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("Datos recibidos:", data);

          // Actualizar datos actuales
          setCurrentData(data);

          // Añadir timestamp actual si no viene en los datos
          const timestamp = data.timestamp || Date.now() / 1000;
          const formattedData = {
            ...data,
            timestamp,
            formattedTime: new Date(timestamp * 1000).toLocaleTimeString(),
          };

          // Actualizar datos históricos
          setHistoricalData((prev) => {
            const newData = [...prev, formattedData];
            // Mantener solo los últimos MAX_HISTORICAL_DATA elementos
            if (newData.length > MAX_HISTORICAL_DATA) {
              return newData.slice(-MAX_HISTORICAL_DATA);
            }
            return newData;
          });
        } catch (error) {
          console.error("Error al procesar datos:", error);
        }
      };

      wsRef.current.onclose = () => {
        console.log("WebSocket desconectado");
        setConnectionStatus("Desconectado");
        setIsConnected(false);

        // Intentar reconectar después de 3 segundos
        setTimeout(() => {
          if (!isConnected) {
            connectWebSocket();
          }
        }, 3000);
      };

      wsRef.current.onerror = (error) => {
        console.error("Error en WebSocket:", error);
        setConnectionStatus("Error de conexión");
      };
    } catch (error) {
      console.error("Error al conectar WebSocket:", error);
      setConnectionStatus("Error de conexión");
    }
  };

  // Desconectar WebSocket
  const disconnectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
    setConnectionStatus("Desconectado");
  };

  // Manejar conexión/desconexión manual
  const toggleConnection = () => {
    if (isConnected) {
      disconnectWebSocket();
    } else {
      connectWebSocket();
    }
  };

  // Conectar al montar el componente
  useEffect(() => {
    connectWebSocket();

    // Limpiar al desmontar
    return () => {
      disconnectWebSocket();
    };
  }, []);

  // Función para determinar el nivel de peligro del sensor IR
  const getProximityLevel = (proximity) => {
    if (proximity < 20)
      return { level: "Alto", color: "#ef4444", bgColor: "#fef2f2" };
    if (proximity < 40)
      return { level: "Medio", color: "#f59e0b", bgColor: "#fffbeb" };
    return { level: "Bajo", color: "#10b981", bgColor: "#ecfdf5" };
  };

  // Datos para gráfica de radar del sensor IR
  const getIRRadarData = () => {
    if (!currentData || !currentData.ir_sensor) return [];

    const { proximity, beacon_distance, beacon_heading } =
      currentData.ir_sensor;
    return [
      { subject: "Proximidad", value: proximity, fullMark: 100 },
      {
        subject: "Distancia Beacon",
        value: beacon_distance || 0,
        fullMark: 100,
      },
      {
        subject: "Dirección",
        value: Math.min(beacon_heading || 0, 100),
        fullMark: 100,
      },
    ];
  };

  // Preparar datos para gráfica histórica
  const getHistoricalChartData = () => {
    return historicalData.map((item, index) => ({
      time: item.formattedTime || `#${index + 1}`,
      proximity: item.ir_sensor?.proximity || 0,
      beaconDistance: item.ir_sensor?.beacon_distance || 0,
      gyroAngle: item.gyro_sensor?.angle || 0,
      gyroRate: Math.abs(item.gyro_sensor?.rate || 0),
    }));
  };

  // Formatear timestamp
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return "No disponible";
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-6 rounded-lg">
      <div className="max-w-7xl mx-auto">
        {/* Encabezado */}
        <header className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                <Activity className="text-blue-400" size={32} />
                Dashboard de Sensores EV3
              </h1>
              <p className="text-gray-600 mt-2">
                Monitoreo en tiempo real de sensores infrarrojos y giroscópicos
              </p>
            </div>

            <div className="flex flex-col items-end gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`px-3 py-1 rounded-full flex items-center gap-2 ${
                    isConnected
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full ${
                      isConnected ? "bg-green-500" : "bg-red-500"
                    }`}
                  ></div>
                  <span className="font-medium">{connectionStatus}</span>
                </div>

                <button
                  onClick={toggleConnection}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    isConnected
                      ? "bg-red-100 text-red-700 hover:bg-red-200"
                      : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                  }`}
                >
                  {isConnected ? "Desconectar" : "Conectar"}
                </button>
              </div>

              {currentData && (
                <div className="text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Clock size={14} />
                    Última actualización:{" "}
                    {formatTimestamp(currentData.timestamp)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Panel de estado actual */}
        {currentData ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Información del robot */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Database className="text-blue-600" />
                Información del Robot
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="font-medium text-gray-700">Plataforma:</span>
                  <span className="font-bold text-blue-700">
                    {currentData.robot_info?.platform || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="font-medium text-gray-700">
                    Versión Python:
                  </span>
                  <span className="font-bold text-blue-700">
                    {currentData.robot_info?.python_version || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="font-medium text-gray-700">ID en BD:</span>
                  <span className="font-bold text-blue-700">
                    {currentData.db_id || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span className="font-medium text-gray-700">Sample ID:</span>
                  <span className="font-bold text-blue-700">
                    {currentData.sample_id || "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Sensor Infrarrojo */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Wifi className="text-purple-600" />
                Sensor Infrarrojo
              </h2>

              <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-medium text-gray-700">Proximidad:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold">
                      {currentData.ir_sensor?.proximity || 0}
                    </span>
                    <span className="text-gray-500">unidades</span>
                  </div>
                </div>

                {/* Indicador de peligro */}
                {currentData.ir_sensor && (
                  <div className="mb-6">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium text-gray-700">
                        Nivel de peligro:
                      </span>
                      <div className="flex items-center gap-2">
                        <AlertTriangle
                          size={18}
                          className={
                            getProximityLevel(currentData.ir_sensor.proximity)
                              .color
                          }
                        />
                        <span
                          className={`font-bold ${
                            getProximityLevel(currentData.ir_sensor.proximity)
                              .color
                          }`}
                        >
                          {
                            getProximityLevel(currentData.ir_sensor.proximity)
                              .level
                          }
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="h-3 rounded-full transition-all duration-500"
                        style={{
                          width: `${100 - currentData.ir_sensor.proximity}%`,
                          backgroundColor: getProximityLevel(
                            currentData.ir_sensor.proximity
                          ).color,
                        }}
                      ></div>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>Seguro</span>
                      <span>Peligroso</span>
                    </div>
                  </div>
                )}

                {/* Datos del beacon */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                    <span className="font-medium text-gray-700">
                      Distancia al Beacon:
                    </span>
                    <span className="font-bold text-purple-700">
                      {currentData.ir_sensor?.beacon_distance || 0} cm
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                    <span className="font-medium text-gray-700">
                      Dirección del Beacon:
                    </span>
                    <span className="font-bold text-purple-700">
                      {currentData.ir_sensor?.beacon_heading || 0}°
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sensor Giroscópico */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Zap className="text-amber-600" />
                Sensor Giroscópico
              </h2>

              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-gray-700">Ángulo:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold text-amber-700">
                        {currentData.gyro_sensor?.angle?.toFixed(1) || 0}
                      </span>
                      <span className="text-gray-500">grados</span>
                    </div>
                  </div>
                  <div className="w-full bg-amber-100 rounded-full h-3">
                    <div
                      className="h-3 rounded-full bg-amber-500 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          (Math.abs(currentData.gyro_sensor?.angle || 0) /
                            360) *
                            100,
                          100
                        )}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-gray-700">
                      Tasa de giro:
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold text-amber-700">
                        {currentData.gyro_sensor?.rate?.toFixed(1) || 0}
                      </span>
                      <span className="text-gray-500">°/s</span>
                    </div>
                  </div>
                  <div className="w-full bg-amber-100 rounded-full h-3">
                    <div
                      className="h-3 rounded-full bg-amber-600 transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          (Math.abs(currentData.gyro_sensor?.rate || 0) / 10) *
                            100,
                          100
                        )}%`,
                      }}
                    ></div>
                  </div>
                </div>

                <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                  <span className="font-medium text-gray-700">Calibrado:</span>
                  <span
                    className={`font-bold ${
                      currentData.gyro_sensor?.calibrated
                        ? "text-green-700"
                        : "text-red-700"
                    }`}
                  >
                    {currentData.gyro_sensor?.calibrated ? "Sí" : "No"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <Activity className="text-blue-600" size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">
              Esperando datos del sensor...
            </h3>
            <p className="text-gray-500">
              Conectándose al WebSocket en ws://127.0.0.1:8000/ws/dashboard
            </p>
          </div>
        )}

        {/* Gráficas */}
        {currentData && historicalData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Gráfica de radar para sensor IR */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <Gauge className="text-purple-600" />
                Estado del Sensor IR
              </h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={getIRRadarData()}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar
                      name="Sensor IR"
                      dataKey="value"
                      stroke="#8b5cf6"
                      fill="#8b5cf6"
                      fillOpacity={0.6}
                    />
                    <Tooltip />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Gráfica histórica */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <TrendingUp className="text-blue-600" />
                Tendencias Históricas
              </h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={getHistoricalChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="proximity"
                      name="Proximidad IR"
                      stroke="#8b5cf6"
                      fill="#8b5cf6"
                      fillOpacity={0.3}
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="beaconDistance"
                      name="Distancia Beacon"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="gyroAngle"
                      name="Ángulo Giroscopio"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm text-gray-500 text-center mt-4">
                Mostrando los últimos{" "}
                {Math.min(historicalData.length, MAX_HISTORICAL_DATA)} registros
              </p>
            </div>
          </div>
        )}

        {/* Información adicional */}
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl shadow-lg p-6 border border-blue-100">
          <h3 className="text-lg font-bold text-gray-800 mb-3">
            Información sobre los sensores
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                <Wifi size={18} className="text-purple-600" />
                Sensor Infrarrojo
              </h4>
              <ul className="text-gray-600 text-sm space-y-1">
                <li>
                  • <span className="font-medium">Proximidad:</span> Valores
                  bajos indican objetos cercanos (más peligroso)
                </li>
                <li>
                  • <span className="font-medium">Beacon distance:</span>{" "}
                  Distancia al beacon infrarrojo en cm
                </li>
                <li>
                  • <span className="font-medium">Beacon heading:</span>{" "}
                  Dirección del beacon en grados
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-700 mb-2 flex items-center gap-2">
                <Zap size={18} className="text-amber-600" />
                Sensor Giroscópico
              </h4>
              <ul className="text-gray-600 text-sm space-y-1">
                <li>
                  • <span className="font-medium">Ángulo:</span> Orientación
                  actual en grados
                </li>
                <li>
                  • <span className="font-medium">Tasa de giro:</span> Velocidad
                  de rotación en grados/segundo
                </li>
                <li>
                  • <span className="font-medium">Calibrado:</span> Indica si el
                  sensor está calibrado correctamente
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sensors;
