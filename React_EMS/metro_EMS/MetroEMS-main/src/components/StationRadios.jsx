import React, { useState, useEffect, useRef } from "react";
import DeviceSummary from "./DeviceSummary";
import {
  ArrowLeft,
  Settings,
  Activity,
  UploadCloud,
  FileText,
  Trash2,
  Download,
  AlertCircle,
  CheckCircle,
  Loader,
  RefreshCcw,
  SettingsIcon,
} from "lucide-react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { apiService } from "../services/apiService";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
// import SignalIconn from './signalIcon';
import SignalIconn from "./signalIcon";
import SettingsPanel from "./setting";
import { handleAuditLog, hasAccess } from "../utlis/authUtils";

const tabs = [
  { name: "Connectivity", icon: <Activity size={18} /> },
  { name: "Configuration", icon: <Settings size={18} /> },
  { name: "Firmware", icon: <UploadCloud size={18} /> },
  { name: "Logs", icon: <FileText size={18} /> },
];

const initialConfig = {
  systemName: "",
  ipAddress: "",
  ssid: "",
  bandwidth: "",
  channel: "",
  radioMode: "",
  country: "",
  hardwareVersion: "",
  serialNumber: "",
  firmwareVersion: "",
  bootloaderVersion: "",
  EthernetMAC: "",
  WiFiMAC: "",
  stationname: "",
  associatedipaddr: "",
  associatedmacaddr: "",
};

const bandwidthOptions = ["20MHz", "40MHz", "80MHz"];
const channelOptions = [
  "Auto",
  "36",
  "40",
  "44",
  "48",
  "149",
  "153",
  "157",
  "158",
  "161",
];
// const radioModeOptions = ['Access Point', 'Client', 'Repeater'];
const radioModeOptions = ["Outdoor Base", "Outdoor Subscriber"];
const countryOptions = ["5 GHz"];

const initialLogs = [
  {
    time: "",
    type: "",
    message: "",
  },
  {
    time: "",
    type: "",
    message: "",
  },
  {
    time: "",
    type: "",
    message: "",
  },
];

const StationRadiosSummary = () => {
  const { id } = useParams();
  const fileRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  // const [activeTab, setActiveTab] = useState('Configuration');
  const [config, setConfig] = useState([]);
  const [monitoring, setMonitoring] = useState({
    tx_rate: "",
  rx_rate: "",

  local_snr: "",
  local_snr1: "",
  local_snr2: "",

  remote_snr: "",
  remote_snr1: "",
  remote_snr2: "",

  local_signal: "",
  local_signal1: "",
  local_signal2: "",

  remote_signal: "",
  remote_signal1: "",
  remote_signal2: "",

  local_noise: "",
  local_noise1: "",
  local_noise2: "",

  remote_noise: "",
  remote_noise1: "",
  remote_noise2: "",

  primaryBasestation: "",
  secondaryBasestation: "",

  latency: "",
  live: false,
  });

  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state || {};
  const deviceInfo = navState?.deviceInfo || null;
  // const targetIp = deviceInfo?.ip || "";
  const targetIp = id || deviceInfo?.ip || "";

  const selectedStation =
    location.state?.selectedStation ||
    location.state?.deviceInfo?.selectedStation;
  const deviceData =
    location.state?.deviceData || location.state?.deviceInfo?.deviceData;

  const [activeTab, setActiveTab] = useState(
    navState.activeTab || "Connectivity",
  );
  const [logs, setLogs] = useState(initialLogs);
  const logsEndRef = useRef(null);
  const logsContainerRef = useRef(null);
  const [followTail, setFollowTail] = useState(true);
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deviceSession, setDeviceSession] = useState(null);
  const [realDeviceData, setRealDeviceData] = useState(null);
  const [summaryExtras, setSummaryExtras] = useState({});
  const [chartData, setChartData] = useState([]);
  const MAX_POINTS = 60;
  const [firmwareFiles, setFirmwareFiles] = useState([]);
  const [selected, setSelected] = useState({});

  const [showAll, setShowAll] = useState(false);
  const sessionId =
    navState.sessionId ||
    navState.sessionResponse?.session_id ||
    navState.sessionResponse?.session ||
    navState.session ||
    new URLSearchParams(location.search).get("session");
  const targetSessionId = navState?.deviceInfo?.sessionId || id;

  const isNewDevice = navState.isNewDevice || false;
  const [firmwareCompleted, setFirmwareCompleted] = useState(false);
  const [deviceTableData, setDeviceTableData] = useState([]);
  const [firmwareList, setFirmwareList] = useState([]);
  const [firmwareResponse, setFirmwareResponse] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [radioSessionId, setRadioSessionId] = useState(null);
  const [upgradeLogs, setUpgradeLogs] = useState([]);
  const [upgradingRowIndex, setUpgradingRowIndex] = useState(null);
  const [configTab, setConfigTab] = useState("basic");
  const [changedConfig, setChangedConfig] = useState({});
  const [isChanged, setIsChanged] = useState(false);
  const [canApply, setCanApply] = useState(false);

  const [upgradePercent, setUpgradePercent] = useState(null);
  const [upgradeStatus, setUpgradeStatus] = useState("");
  const [configData, setConfigData] = useState([]);
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [troubleStep, setTroubleStep] = useState(1);
  const [loadingRefresh, setLoadingRefresh] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [loadingLogRefresh, setLoadingLogRefresh] = useState(false);
    const [dowloadStatusPopup,setDowloadStatusPopup] = useState(false);
        const [downloadMessage, setDownloadMessage] = useState("");
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [originalConfig, setOriginalConfig] = useState(null);
  const [isApplyConfirmed, setIsApplyConfirmed] = useState(false);

  const systemName = config?.systemName || deviceInfo?.systemName || "Unknown";

  const SignalStrength = ({ value }) => {
    const MIN = 0;
    const MAX = 0.25;

    const normalized = Math.min(Math.max((value - MIN) / (MAX - MIN), 0), 1);

    const activeCells = Math.ceil(normalized * 5);

    const getClass = (cell) =>
      cell <= activeCells ? "fill-green-400" : "fill-gray-400";

    return <SignalIconn getClass={getClass} />;
  };

  // useEffect(() => {
  // const checkBackendAndLoadDevice = async () => {
  //   try {
  //     setIsLoading(true);
  //     setError(null);

  //     const connected = await apiService.checkBackendConnection();
  //     setIsBackendConnected(connected);

  //     if (connected && targetIp) {
  //       const deviceConfig = await apiService.getDeviceConfiguration(targetIp);

  //       if (deviceConfig) {
  //         setConfigData(deviceConfig);
  //       }
  //     } else {
  //       // Demo mode
  //       setConfig(initialConfig);
  //     }

  //   } catch (err) {
  //     console.error("Backend connection failed:", err);
  //     setIsBackendConnected(false);
  //     setError("Backend connection failed. Running in demo mode.");
  //     setConfig(initialConfig);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  // checkBackendAndLoadDevice();

  // },[targetIp])

  // const sessionId = location.state?.sessionId || new URLSearchParams(location.search).get('session');

  useEffect(() => {
    // Pre-fill with clicked device info if present
    if (location.state?.deviceInfo?.ip) {
      setConfig((prev) => ({
        ...prev,
        ipAddress: location?.state?.deviceInfo?.ip || id,
        systemName: location?.state?.deviceInfo?.name || prev.systemName,
      }));
    }

    const checkBackendAndLoadDevice = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Check backend connectivity
        const connected = await apiService.checkBackendConnection();
        setIsBackendConnected(connected);

        // If we have a session ID, load the device session
        if (connected && sessionId) {
          try {
            const session = await apiService.getDeviceSession(sessionId);
            setDeviceSession(session);

            // Update config with real device data
            if (session.device_info) {
              setConfig((prevConfig) => ({
                ...prevConfig,
                systemName: session.device_info.name || prevConfig.systemName,
                ipAddress:
                  session.device_info.ip_address || prevConfig.ipAddress,
                // Add other real device properties as available
              }));
            }

            // Load real device configuration
            const deviceConfig =
              await apiService.getDeviceConfiguration(targetSessionId);
            if (deviceConfig) {
              setRealDeviceData(deviceConfig);
              // Backend returns { systemName, ipAddress, ... } OR { config: {...} }
              const cfg = deviceConfig.config
                ? deviceConfig.config
                : deviceConfig;
              setConfig((prevConfig) => ({
                ...prevConfig,
                ...cfg,
              }));
            }
          } catch (sessionError) {
            console.warn("Failed to load device session:", sessionError);
            setError("Failed to load device session. Using demo mode.");
          }
        }
      } catch (err) {
        console.error("Backend connection failed:", err);
        setIsBackendConnected(false);
        setError("Backend connection failed. Running in demo mode.");
      } finally {
        setIsLoading(false);
      }
    };

    checkBackendAndLoadDevice();
  }, [sessionId]);

  useEffect(() => {
    if (location.state?.deviceInfo?.ip) {
      setConfig((prev) => ({
        ...prev,
        ipAddress: location.state.deviceInfo.ip,
        systemName: location.state.deviceInfo.name || prev.systemName,
      }));
    }
  }, [location.state]);

  const handleChange = (e) => {
    setConfig({ ...config, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isBackendConnected && sessionId) {
        // Save configuration to real device via backend
        await apiService.updateDeviceConfiguration(sessionId, config);
        alert("Configuration saved to device successfully!");
      } else {
        // Demo mode
        alert("Configuration saved!\n" + JSON.stringify(config, null, 2));
      }
    } catch (err) {
      console.error("Failed to save configuration:", err);
      setError("Failed to save configuration: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // const handleDownload = () => {
  //   const logText = logs.map(log => `${log.time} ${log.type}: ${log.message}`).join('\n');
  //   const blob = new Blob([logText], { type: 'text/plain' });
  //   const url = URL.createObjectURL(blob);
  //   const a = document.createElement('a');
  //   a.href = url;
  //   a.download = 'system_logs.txt';
  //   a.click();
  //   URL.revokeObjectURL(url);
  // };

  const handleClear = () => setLogs([]);

  useEffect(() => {
    if (activeTab !== "Connectivity") return;

    const updateMonitoring = async () => {
      if (isBackendConnected && sessionId) {
        try {
          // Get real monitoring data from backend
          const monitoringData =
            await apiService.getDeviceMonitoring(targetSessionId);
          if (monitoringData) {
            const next = {
              signal: Number(
                monitoringData.signal_strength ?? monitoring.signal,
              ),
              localsnr: Number(monitoringData.localsnr ?? monitoring.local_snr),
              remotesnr: Number(
                monitoringData.remotesnr ?? monitoring.remote_snr,
              ),
              tx: Number(monitoringData.tx_rate ?? monitoring.tx_rate),
              rx: Number(monitoringData.rx_rate ?? monitoring.rx_rate),
              latency: Number(monitoringData.latency ?? monitoring.latency),
            };
            setMonitoring(next);
            setChartData((prev) => {
              const t = new Date();
              const point = {
                t: t.toLocaleTimeString(),
                localsnr: next.localsnr,
                remotesnr: next.remotesnr,
                tx: next.tx,
                rx: next.rx,
                latency: next.latency,
              };
              const arr = [...prev, point];
              return arr.length > MAX_POINTS
                ? arr.slice(arr.length - MAX_POINTS)
                : arr;
            });
          }
        } catch (err) {
          console.warn(
            "Failed to fetch real monitoring data, using simulation:",
            err,
          );
          // Fall back to simulation
          const sim = {
            signal: Number((70 + Math.random() * 10).toFixed(2)),
            snr: Number((40 + Math.random() * 10).toFixed(1)),
            tx: Math.floor(120 + Math.random() * 40),
            rx: Math.floor(100 + Math.random() * 30),
            latency: Math.floor(120 + Math.random() * 20),
          };
          setMonitoring(sim);
          setChartData((prev) => {
            const t = new Date();
            const point = { t: t.toLocaleTimeString(), ...sim };
            const arr = [...prev, point];
            return arr.length > MAX_POINTS
              ? arr.slice(arr.length - MAX_POINTS)
              : arr;
          });
        }
      } else {
        // Demo mode - keep lightweight placeholder values
        const sim = {
          signal: Number((70 + Math.random() * 10).toFixed(2)),
          snr: Number((40 + Math.random() * 10).toFixed(1)),
          tx: Math.floor(120 + Math.random() * 40),
          rx: Math.floor(100 + Math.random() * 30),
          latency: Math.floor(120 + Math.random() * 20),
        };
        setMonitoring(sim);
        setChartData((prev) => {
          const t = new Date();
          const point = { t: t.toLocaleTimeString(), ...sim };
          const arr = [...prev, point];
          return arr.length > MAX_POINTS
            ? arr.slice(arr.length - MAX_POINTS)
            : arr;
        });
      }
    };

    updateMonitoring();

    const interval = setInterval(updateMonitoring, 1000);
    return () => clearInterval(interval);
  }, [activeTab, isBackendConnected, sessionId]);

  useEffect(() => {
    if (!(activeTab === "Logs")) return;
    let cancelled = false;

    const fetchLogs = async () => {
      if (isBackendConnected && targetSessionId) {
        try {
          const newLogs =
            await apiService.getDeviceLogsEnhanced(targetSessionId);
          if (!cancelled && Array.isArray(newLogs)) {
            // Normalize possible shapes
            // const normalized = newLogs.map(l => ({
            //   time: l.time || l.timestamp || new Date().toISOString(),
            //   type: l.type || l.level || 'INFO',
            //   message: l.message || l.msg || ''
            // }));
            const normalized = newLogs.map((l) => {
              if (typeof l === "number" || typeof l === "string") {
                return {
                  time: new Date().toISOString(),
                  type: "INFO",
                  message: l.toString(),
                };
              }
              return {
                time: l.time || l.timestamp || new Date().toISOString(),
                type: l.type || l.level || "INFO",
                message: l.message || l.msg || "",
              };
            });
            // Merge by time+message (simple de-dup)
            setLogs((prev) => {
              const seen = new Set(prev.map((p) => `${p.time}|${p.message}`));
              const merged = [...prev];
              for (const n of normalized) {
                const key = `${n.time}|${n.message}`;
                if (!seen.has(key)) merged.push(n);
              }
              // Keep last 500 logs
              return merged.length > 500
                ? merged.slice(merged.length - 500)
                : merged;
            });
          }
        } catch (e) {
          // ignore transient errors
        }
      } else {
        if (activeTab === "Logs") {
          // In demo, append a synthetic log periodically
          const now = new Date();
          // setLogs(prev => {
          //   const demo = {
          //     time: `[${now.toLocaleString()}]` ,
          //     type: Math.random() < 0.1 ? 'WARN' : 'INFO',
          //     message: Math.random() < 0.5 ? 'Periodic health check OK' : 'Monitoring tick update'
          //   };
          //   const arr = [...prev, demo];
          //   return arr.length > 200 ? arr.slice(arr.length - 200) : arr;
          // });
        }
      }
    };

    // Initial call and interval setup
    fetchLogs();
    // const id = setInterval(fetchLogs, 1000);
    // return () => { cancelled = true; clearInterval(id); };
  }, [activeTab, isBackendConnected, targetSessionId]);

  // // Auto-scroll the visible logs container only when following the tail
  // useEffect(() => {
  //   const el = logsContainerRef.current;
  //   if (!el || !followTail) return;
  //   // Scroll the container to bottom without affecting the page scroll
  //   el.scrollTop = el.scrollHeight;
  // }, [logs, followTail]);

  useEffect(() => {
    if (!showAll) return;
    const el = logsContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [logs, showAll]);

  const handleLogsScroll = () => {
    const el = logsContainerRef.current;
    if (!el) return;
    const threshold = 16;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom > threshold) {
      if (followTail) setFollowTail(false);
    } else {
      if (!followTail) setFollowTail(true);
    }
  };

  const { type } = useParams();

  //  useEffect(() => {
  //     if (location.pathname.endsWith('/firmware')) {
  //       setActiveTab('Firmware');
  //     }
  //   }, [location.pathname]);

  useEffect(() => {
    if (isNewDevice) {
      setActiveTab("Firmware");
    }
  }, [isNewDevice]);

  useEffect(() => {
    if (isNewDevice && !firmwareCompleted && activeTab !== "Firmware") {
      setActiveTab("Firmware");
    }
  }, [activeTab, firmwareCompleted, isNewDevice]);

  useEffect(() => {
    if (activeTab !== "Firmware") return;
    fetchFirmwareList();
  }, [activeTab]);

  const fetchFirmwareList = async () => {
    try {
      const fwResp = await apiService.getFirmwareList();
      const files = fwResp?.files || fwResp?.data || [];

      let runningFilename = null;

      if (sessionId) {
        const currentFwResp = await apiService.getCurrentFirmware(sessionId);
        runningFilename =
          currentFwResp?.actualName ||
          currentFwResp?.fileName ||
          currentFwResp?.file_name ||
          currentFwResp?.firmware ||
          currentFwResp ||
          null;
      }

      const trainRadiosFiles = files.filter((f) =>
        ["SN"].includes(f.device_type?.toUpperCase()),
      );

      setDeviceTableData(
        trainRadiosFiles.map((file) => {
          const filename = file.actualName || file.file_name;

          if (filename === runningFilename) {
            return {
              filename,
              firmware: file.version || "N/A",
              status: "current",
            };
          }

          if (file.status === "already_exists") {
            return {
              filename,
              firmware: file.version || "N/A",
              status: "upgrade",
            };
          }

          return {
            filename,
            firmware: file.version || "N/A",
            status: "download",
          };
        }),
      );
    } catch (error) {
      console.error("Failed to fetch firmware list:", error);
    }
  };

  const handlePushFirmware = async (filename, index) => {
    try {
      setDeviceTableData((prev) =>
        prev.map((row, i) =>
          i === index ? { ...row, status: "downloading" } : row,
        ),
      );

      const response = await apiService.pushFirmware(filename);

      const alreadyExists =
        response?.alreadyExists || response?.status === "already_exists";

      if (alreadyExists) {
        alert(`Firmware ${filename} already exists in Firmware EMS folder`);
      } else {
        alert(`downloaded successfully`);
      }

      await fetchFirmwareList();
    } catch (err) {
      console.error(err);

      setDeviceTableData((prev) =>
        prev.map((row, i) =>
          i === index ? { ...row, status: "download" } : row,
        ),
      );

      alert(`Failed to download firmware ${filename}`);
    }
  };

  const handleCheckboxToggle = (row) => {
    setSelectedRows((prev) => {
      const exists = prev.some((item) => item.filename === row.filename);

      if (exists) {
        return prev.filter((item) => item.filename !== row.filename);
      } else {
        return [...prev, row];
      }
    });
  };

  useEffect(() => {
    const el = document.getElementById("upgradeLogsBox");
    if (el) el.scrollTop = el.scrollHeight;
  }, [upgradeLogs]);

  const lastUpgradeStatusRef = useRef(null);

  const STATUS_PROGRESS_MAP = {
    "firmware update triggered": 0,
    "download in progress...": 25,
    "signature check in progress...": 50,
    "write on flash in progress...": 75,
    "the device is rebooting...": 90,
    "idle...": 100,
  };

  const handleFirmwareUpgrade = async (row, index) => {
    try {
      setUpgradingRowIndex(index);

      setDeviceTableData((prev) =>
        prev.map((r, i) => (i === index ? { ...r, status: "upgrading" } : r)),
      );

      const filePathResp = await apiService.getFirmwareFilePath(row.filename);
      if (!filePathResp?.filePath) {
        throw new Error("Firmware file path not found");
      }

      await apiService.fileCopy(filePathResp.filePath);

      setUpgradeLogs([]);
      setUpgradePercent(0);
      setUpgradeStatus("Starting firmware upgrade...");
      lastUpgradeStatusRef.current = null;

      await apiService.firmwareUpgrade(
        {
          targetSessionId,
          ip: deviceInfo.ip,
          fileName: row.filename,
        },
        (statusMessage) => {
          if (!statusMessage) return;

          const normalized = statusMessage.trim().toLowerCase();

          setUpgradeLogs([`status: ${statusMessage}`]);

          if (lastUpgradeStatusRef.current === normalized) {
            return;
          }

          lastUpgradeStatusRef.current = normalized;
          setUpgradeStatus(statusMessage);

          if (STATUS_PROGRESS_MAP.hasOwnProperty(normalized)) {
            setUpgradePercent(STATUS_PROGRESS_MAP[normalized]);
          }
        },
      );

      await fetchFirmwareList();
      await apiService.getCurrentFirmware(targetSessionId);

      setDeviceTableData((prev) =>
        prev.map((r, i) => (i === index ? { ...r, status: "current" } : r)),
      );

      setSelectedRows((prev) =>
        prev.filter((r) => r.filename !== row.filename),
      );

      alert("Firmware upgraded successfully");
    } catch (error) {
      console.error("Firmware upgrade failed:", error);

      setDeviceTableData((prev) =>
        prev.map((r, i) => (i === index ? { ...r, status: "upgrade" } : r)),
      );

      alert(error.message || "Firmware upgrade failed");
    } finally {
      setUpgradingRowIndex(null);
    }
  };

  useEffect(() => {
    if (!targetIp) return;

    if (activeTab === "Connectivity") {
      fetchConnectivity();
      fetchConfiguration();
    } else if (activeTab === "Configuration") {
      fetchConfiguration();
    } else if (activeTab === "Firmware") {
      fetchFirmware();
    } else if (activeTab === "Logs") {
      fetchConfiguration();
      fetchLogs();
    }
  }, [activeTab, targetIp]);

  const fetchConnectivity = async () => {
    try {
      setError(null);

      const data = await apiService.getDeviceMonitoring(targetSessionId);
      setMonitoring({
        local_snr: data.localsnr,
        remote_snr: data.remotesnr,
        tx_rate: data.tx_rate,
        rx_rate: data.rx_rate,
        latency: data.latency,
      });
    } catch (e) {
      console.error(e);
      setError("Connectivity API failed");
    }
  };

  const fetchConfiguration = async () => {
    try {
      setError(null);

      const cfg = await apiService.getDeviceConfiguration(targetSessionId);

      setConfig((prev) => ({
        ...initialConfig,
        ...(cfg || {}),
      }));
      setOriginalConfig(cfg);
    } catch (e) {
      console.error(e);
      setError("Configuration API failed");
      setConfig(initialConfig);
    }
  };

  const fetchFirmware = async () => {
    try {
      setError(null);

      const list = await apiService.getFirmwareList();
      setFirmwareList(list);
    } catch (e) {
      console.error(e);
      setError("Firmware API failed");
    }
  };

  useEffect(() => {
    if (activeTab === "Logs") {
      fetchLogs();
    }
  }, [targetSessionId, activeTab]);

  const fetchLogs = async () => {
    setLoadingRefresh(true);
    try {
      setError(null);

      const logData = await apiService.getDeviceLogsEnhanced(targetSessionId);
      setLogs(logData);
    } catch (e) {
      console.error(e);
      setError("Logs API failed");
    } finally {
      setLoadingRefresh(false);
    }
  };

  const antennaValues = {
    A1: 1,
    A2: 2,
    A3: 4,
  };
  const getTxAntennaValue = (selected) => {
    return selected.reduce((sum, ant) => sum + antennaValues[ant], 0);
  };

  const bandwidthOptions = ["20", "40"];
  const radioStatusOptions = [
    { label: "Enable", value: 1 },
    { label: "Disable", value: 2 },
  ];
  const radioModeOptions = ["SU", "BSU"];
  const frequencyDomainOptions = [
  { value: "1", label: "United States All (5.3 + 5.4 with DFS and 5.8 without DFS)" },
  { value: "2", label: "United States Adhoc (5.8 without DFS only)" },
  { value: "3", label: "United States 2.4 GHz" },
  { value: "4", label: "World All" },
  { value: "5", label: "World 4.9 GHz" },
  { value: "6", label: "World 2.4 GHz" },
  { value: "7", label: "World 2.3 GHz" },
  { value: "8", label: "World 2.5 GHz" },
  { value: "9", label: "Canada 5 GHz" },
  { value: "10", label: "Russia 5 GHz" },
  { value: "11", label: "Taiwan 5 GHz" },
  { value: "12", label: "United States 5 GHz " },
  { value: "13", label: "Canada 5.8 GHz" },
  { value: "14", label: "Russia Frequency Convertor" },
  { value: "15", label: "Japan 2.4 GHz" },
  { value: "16", label: "Japan 4.9 GHz" },
  { value: "17", label: "World 5.9 GHz" },
  { value: "18", label: "United States 5.3 and 5.8 GHz" },
  { value: "19", label: "India 5.8 GHz" },
  { value: "20", label: "World 5.8 GHz" },
  { value: "21", label: "Indonesia 5.7 GHz" },
  { value: "22", label: "MiniPci Russia 6.4 GHz" },
  { value: "23", label: "United States 5.2 and 5.8 GHz" },
  { value: "24", label: "Egypt 5.8 GHz" },
  { value: "25", label: "Thailand 2.4 GHz" },
  { value: "26", label: "Thailand 5.2 GHz" },
  { value: "27", label: "Thailand 5.6 GHz" },
  { value: "28", label: "United States 4.9 and 5 GHz" },
  { value: "29", label: "United States 5.3 and 5.4 GHz" },
  { value: "30", label: "Malaysia 5.4 GHz" },
  { value: "31", label: "Malaysia 5.8 GHz" },
  { value: "32", label: "Afghanistan 5.8 GHz" },
  { value: "33", label: "Canada 5.2 GHz" },
  { value: "34", label: "Canada 5.3 and 5.4 GHz" },
  { value: "35", label: "Singapore 5.4 GHz" },
  { value: "36", label: "Singapore 5.8 GHz" },
  { value: "37", label: "Nigeria 5.3 GHz" },
  { value: "38", label: "Nigeria 5.4 GHz" },
  { value: "39", label: "Nigeria 5.8 GHz" },
  { value: "40", label: "Nigeria 5.3 and 5.8 GHz" },
  { value: "41", label: "China 5.2 GHz" },
  { value: "42", label: "China 5.8 GHz" },
  { value: "43", label: "Bahrain 2.4 GHz" },
];

const getConfigLabel = (key, value) => {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  const optionsMap = {
    DDRSstatus: radioStatusOptions,
    dataStreams: dataStreamsOptions,
    frequencyDomain: frequencyDomainOptions,
    ATPCstatus: radioStatusOptions,
    DDRSmaxDataRate: getDdrsOptions(),
    DDRSminDataRate: getDdrsOptions(),
    freqDomain: frequencyDomainOptions,
    autoChannelSelection: radioStatusOptions,
  };

  const options = optionsMap[key];

  if (options) {
    const matchedOption = options.find(
      (opt) => String(opt.value) === String(value)
    );

    return matchedOption ? matchedOption.label : value;
  }

  // For fields that don't have mapped options
  return value;
};


  const preferredChannelsOptions = [-2, -1, 0, 1, 2];
  const operationalModeOptions = ["HT", "VHT"];
  const frequencyExtensionOptions = [
    { label: "upperExtensionChannel", value: 1 },
    { label: "lowerExtensionChannel", value: 2 },
  ];
  const satelliteDensityOptions = [
    { label: "Disable", value: 1 },
    { label: "Large", value: 2 },
    { label: "Medium", value: 3 },
    { label: "Small", value: 4 },
    { label: "Mini", value: 5 },
    { label: "Micro", value: 6 },
  ];

  const dataStreamsOptions = [
    { label: "Single", value: 1 },
    { label: "Dual", value: 2 },
    { label: "Auto", value: 3 },
  ];
   const singleStOptions = [
    { label: "MCS0 (6.5Mbps)", value: 0 },
    { label: "MCS1 (13Mbps)", value: 1},
    { label: "MCS2 (19.5Mbps)", value: 2 },
    { label: "MCS3 (26Mbps)", value: 3 },
    { label: "MCS4 (39Mbps)", value: 4 },
    { label: "MCS5 (52Mbps)", value: 5 },
    { label: "MCS6 (58.5Mbps)", value: 6 },
    { label: "MCS7 (65Mbps)", value: 7 },
    { label: "MCS8 (78Mbps)", value: 8 },
  ];
  const dualStOptions = [
     { label: "MCS0 (13Mbps)", value: 7 },
    { label: "MCS1 (26Mbps)", value: 8 },
    { label: "MCS2 (39Mbps)", value: 9 },
    { label: "MCS3  (52Mbps)", value: 10 },
    { label: "MCS4  (78Mbps)", value: 11 },
    { label: "MCS5  (104Mbps)", value: 12 },
    { label: "MCS6  (117Mbps)", value: 13 },
    { label: "MCS7  (130Mbps)", value: 14 },
    { label: "MCS8  (156Mbps)", value: 15 },
  ];

  const autoStOptions = [
  { label: "MCS0 (6.5Mbps)", value: 0 },
  { label: "MCS1 (13Mbps)", value: 1 },
  { label: "MCS2 (19.5Mbps)", value: 2 },
  { label: "MCS3 (26Mbps)", value: 3 },
  { label: "MCS4 (39Mbps)", value: 4 },
  { label: "MCS5 (52Mbps)", value: 5 },
  { label: "MCS6 (58.5Mbps)", value: 6 },
  { label: "MCS7 (65Mbps)", value: 7 },
  { label: "MCS8 (78Mbps)", value: 8 },
  { label: "MCS9 (13Mbps)", value: 9 },
  { label: "MCS10 (26Mbps)", value: 10 },
  { label: "MCS11 (39Mbps)", value: 11 },
  { label: "MCS12 (52Mbps)", value: 12 },
  { label: "MCS13 (78Mbps)", value: 13 },
  { label: "MCS14 (104Mbps)", value: 14 },
  { label: "MCS15 (117Mbps)", value: 15 },
  { label: "MCS16 (130Mbps)", value: 16 },
  { label: "MCS17 (156Mbps)", value: 17 },
];

  const channelOptions = [
    "Auto",
    "36",
    "40",
    "44",
    "48",
    "149",
    "153",
    "157",
    "158",
    "161",
  ];

  // const [dataStream, setDataStream] = useState(1);
  // const [ddrsStatus, setDdrsStatus] = useState(1);

  const getDdrsOptions = () => {
    if (config?.config?.dataStreams === "1") return singleStOptions; // Single
    if (config?.config?.dataStreams === "2") return dualStOptions; // Dual
    if (config?.config?.dataStreams === "3") return autoStOptions; // Auto
    return [];
  };

  const [saveLoading, setSaveLoading] = useState(false);
  const handleSaveConfiguration = async () => {
    try {
      setSaveLoading(true);
      const response1 = await apiService.updateDeviceConfiguration(
        targetSessionId,
        changedConfig,
      );

      if (response1?.ok === true || response1?.status === 200) {
        setIsChanged(false);
        setCanApply(true);
      } else {
        console.error("First API call did not succeed:", response1);
      }
    } catch (error) {
      console.error("API call failed:", error);
    } finally {
      setSaveLoading(false);
    }
  };

  const [loading, setLoading] = useState(false);
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // const handleApplyConfiguration = async () => {
  //   const ip = location.state?.deviceInfo?.ip;

  //   if (!targetSessionId) {
  //     console.error("Session ID not found");
  //     return;
  //   }

  //   try {
  //     setLoading(true);

  //     const resp = await apiService.applyConfiguration(targetSessionId);
  //     console.log("Applied successfully:", resp);

  //     setCanApply(false);
  //      await delay(30000);
  //     await fetchConfiguration();

  //   } catch (error) {
  //     console.error("Apply failed:", error);
  //   } finally {
  //   setLoading(false);
  // }
  // };

  const handleApplyConfiguration = async () => {
    const ip = location.state?.deviceInfo?.ip;

    if (!targetSessionId) {
      console.error("Session ID not found");
      return;
    }

    try {
      setLoading(true);

      const commitResp = await apiService.applyCommit(targetSessionId);

      if (!commitResp) {
        throw new Error("Commit failed");
      }

      console.log("Commit successful");

      const rebootResp = await apiService.applyConfiguration(targetSessionId);

      if (!rebootResp) {
        throw new Error("Reboot failed");
      }

      console.log("Reboot triggered");

      setCanApply(false);

      await delay(30000);

      await fetchConfiguration();
    } catch (error) {
      console.error("Apply process failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStationConfigChange = (key, value) => {
    setConfig((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        [key]: value,
      },
    }));
    setIsChanged(true);

    setChangedConfig((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleOpenConfigModal = () => {
  if (!isChanged) return;

  setShowConfigModal(true);
};


const handleResetConfiguration = () => {
  setConfig((prev) => ({
    ...prev,
    config: {
      ...originalConfig.config,
    },
  }));

  setChangedConfig({});

  setIsChanged(false);
  setCanApply(false);

  setShowConfigModal(false);
};

const handleConfirmSave = async () => {
  try {
    setLoading(true);

    // Step 1: Save configuration
    const saveResp = await apiService.updateDeviceConfiguration(
      targetSessionId,
      changedConfig
    );

    if (!(saveResp?.ok === true || saveResp?.status === 200)) {
      throw new Error("Configuration save failed");
    }

    // Step 2: Commit configuration
    const commitResp = await apiService.applyCommit(targetSessionId);

    if (!commitResp) {
      throw new Error("Configuration commit failed");
    }

    // Step 3: Apply configuration
    const applyResp = await apiService.applyConfiguration(targetSessionId);

    if (!applyResp) {
      throw new Error("Configuration apply failed");
    }
     alert("Configuration saved successfully!");
    setIsChanged(false);
    setCanApply(false);
    setChangedConfig({});
    setShowConfigModal(false);

    await delay(30000);

    await fetchConfiguration();

  } catch (error) {
    console.error("Apply configuration failed:", error);
  } finally {
    setLoading(false);
  }
};


  const getTxSelectedAntennas = (value) => {
    if (!value) return [];
    return Object.keys(antennaMap).filter((key) => value & antennaMap[key]);
  };

  const handleTxAntennaChange = (antenna, checked) => {
    let current = config?.config?.txAntennas || 0;

    if (checked) {
      current |= antennaMap[antenna];
    } else {
      current &= ~antennaMap[antenna];
    }

    handleStationConfigChange("txAntennas", current);
  };

  const antennaMap = {
    A1: 1,
    A2: 2,
    A3: 4,
  };

  const getSelectedAntennas = (value) => {
    if (!value) return [];

    return Object.keys(antennaMap).filter((key) => value & antennaMap[key]);
  };

  const handleRxAntennaChange = (antenna, checked) => {
    let current = config?.config?.rxAntennas || 0;

    if (checked) {
      current |= antennaMap[antenna];
    } else {
      current &= ~antennaMap[antenna];
    }

    handleStationConfigChange("rxAntennas", current);
  };



  const handleDownloadStationLogs = async () => {
    if (!targetSessionId) return;
     setLoadingLogRefresh(true);
     setDowloadStatusPopup(false);
    try {
      const rawLogs = await apiService.getStationLogsDownload(targetSessionId);
      if (!rawLogs) {
      throw new Error("Failed to download logs.");
    }
  
      const blob = new Blob([rawLogs], {
        type: "text/plain",
      });
  
      const url = window.URL.createObjectURL(blob);
  
      const link = document.createElement("a");
      link.href = url;
      link.download = `Station_${targetSessionId}_logs.txt`;
  
      document.body.appendChild(link);
      link.click();
  
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      setDownloadMessage("Logs downloaded successfully!");
  
    } catch (error) {
      console.error("Error downloading station logs:", error);
       setDownloadMessage(
      error.response?.data?.message || "Failed to download logs."
    );
    } finally {
       setLoadingLogRefresh(false);
       setDowloadStatusPopup(true);
    }
  };

  return (
    <>
     <div className="flex justify-end p-4 fixed top-20 right-0 mr-4 mt-4 z-10">
                    <button
                disabled={!hasAccess()}
                       onClick={() =>{ setShowSettings(true);
                         handleAuditLog("Settings icon", "Clicked on settings icon");
                       }}
                       className={`w-10 h-10 rounded-xl
                     flex items-center justify-center
                     transition
                     ${
                       hasAccess()
                         ? "text-text hover:bg-black/10 cursor-pointer"
                         : "text-[rgb(4,4,4)] opacity-50 cursor-not-allowed"
                     }`}
                   title="Settings"
              >
                <SettingsIcon
                  size={35}
                  className="accentColor"
                />
              </button>
                  </div>
    <div className="min-h-screen flex items-center justify-center bg-primary">
      <div className="w-full max-w-[896px] max-h-[896px] min-w-[896px] min-h-[896px] mx-auto bg-card backdrop-blur-md rounded-2xl shadow-2xl p-5">
        <button
          onClick={() =>
            navigate("/stationview", {
              state: {
                selectedStation,
                deviceData,

                // selectedStation: location?.state?.deviceInfo?.selectedStation,
                //   deviceData: location?.state?.deviceInfo?.deviceData
              },
            })
          }
          className="mb-2 text-text hover:text-text font-semibold flex items-center gap-2"
        >
          <ArrowLeft size={20} /> Back to Station Menu
        </button>

        <div className="flex items-center gap-4 w-full justify-center">
          <h2 className="text-2xl text-text font-semibold mb-2">
            {isNewDevice && activeTab === "Firmware"
              ? "Firmware Installation"
              : `${type
                  ?.replace(/-/g, " ")
                   .replace(/s$/, "")
                  .replace(/\b\w/g, (c) => c.toUpperCase())}`}
          </h2>
        </div>
        
        <div className="grid grid-cols-2 gap-x-8">
  <div className="flex flex-col items-start">
    <h2 className="text-md text-text">
      <span className="font-normal pr-[31px]">IP Address </span>
     <span className="font-normal">:</span>
      <span className="font-bold pl-[3px]">
        {config?.config?.ipAddress || "N/A"}
      </span>
    </h2>
     <h2 className="text-md text-text">
      <span className="font-normal">Serial Number  <span className="font-normal pr-[5px] pl-[5px]">:</span></span>
      <span className="font-bold">
        {config?.config?.serialNumber || "N/A"}
      </span>
    </h2>

  </div>

  <div className="flex flex-col items-start pl-[130px]">
    <h2 className="text-md text-text">
      <span className="font-normal">Firmware Version <span className="font-normal pr-[5px] pl-[5px]">:</span> </span>
      <span className="font-bold">
        {config?.config?.firmwareVersion || "N/A"}
      </span>
    </h2>
    <h2 className="text-md text-text">
      <span className="font-normal">Status  </span>
      <span className="font-normal pl-[86px] pr-[9px]">:</span>
      <span className="font-bold text-green-500">{config?.config?.sysUpTime ? "Connected" : "Not Connected"}</span>
    </h2>

  </div>
</div>




        {isLoading && (
          <div className="mb-6 flex items-center justify-center py-8">
            <div className="text-center">
              <Loader
                size={32}
                className="animate-spin text-text mx-auto mb-2"
              />
              <p className="text-text text-sm">Loading device data...</p>
            </div>
          </div>
        )}

        <div className="flex border-b border-blue-700 mb-4 mt-2">
          {tabs.map((tab) => {
            const isDisabled =
              isNewDevice & !firmwareCompleted && tab.name !== "Firmware";
            return (
              <button
                key={tab.name}
                disabled={isDisabled}
                onClick={() =>{ setActiveTab(tab.name);
                  handleAuditLog("Individual Station Radio page", `${tab.name}`);
                }}
                className={`flex items-center gap-2 px-6 py-3 font-semibold text-sm transition
                            ${
                              activeTab === tab.name
                                ? "text-text border-b-2 border-cyan-300"
                                : "text-text border-b-2 border-transparent"
                            }
                            ${
                              isDisabled
                                ? "opacity-40 cursor-not-allowed"
                                : "hover:text-text"
                            }
                          `}
              >
                {tab.icon}
                {tab.name}
              </button>
            );
          })}
        </div>
        {activeTab === "Configuration" && (
          <>
            <div className="flex gap-4 justify-center mb-6">
              <button
                onClick={() =>{ setConfigTab("basic");
                  handleAuditLog("Station Radio Configuration", "Basic");
                }}
                className={`px-4 py-2 rounded-t-md font-medium ${
                  configTab === "basic"
                    ? "bg-buttonPrimary text-white"
                    : "text-text hover:text-text"
                }`}
              >
                Basic
              </button>

              <button
                onClick={() =>{ setConfigTab("advanced");
                   handleAuditLog("Station Radio Configuration", "Advanced");
                }}
                className={`px-4 py-2 rounded-t-md font-medium ${
                  configTab === "advanced"
                    ? "bg-buttonPrimary text-white"
                    : "text-text hover:text-text"
                }`}
              >
                Advanced
              </button>
            </div>

            {configTab === "basic" && (
              <form className="flex flex-col margin-auto gap-12 justify-center mr-[48px] mt-2">
                <div className="flex flex-col gap-2 w-[500px] m-auto justify-center content-center">
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Radio Mode
                    </label>
                    <input
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.radioMode || ""}
                      disabled
                    />
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Frequency Domain
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.freqDomain ?? ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "freqDomain",
                          e.target.value === "" ? null : e.target.value,
                        )
                      }
                    >
                      <option value="">Canada 5.2 GHz</option>

                      {frequencyDomainOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Preferred Channel Bandwidth
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.bandwidth ?? ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "bandwidth",
                          e.target.value === "" ? null : Number(e.target.value),
                        )
                      }
                    >
                      <option value="">Select</option>

                      {bandwidthOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt} MHz
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Active Bandwidth
                    </label>
                    <input
                      className="w-full bg-input text-text px-4 rounded-md text-md pl-[20px]"
                      value={config?.config?.currentChannelBandwidth || ""}
                      disabled
                    />
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Operational Mode
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.operationalMode ?? ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "operationalMode",
                          e.target.value === "" ? null : e.target.value,
                        )
                      }
                    >
                      <option value="">Select Mode</option>

                      {operationalModeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Auto Channel Selection
                    </label>

                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.autoChannelSelection ?? ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "autoChannelSelection",
                          e.target.value === "" ? null : e.target.value,
                        )
                      }
                    >
                      <option value="">Select Channel</option>

                      {radioStatusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Preferred Channel
                    </label>

                    <input
                      className="w-full bg-input text-text px-4 rounded-md text-md pl-[20px]"
                      value={config?.config?.prefChannel || ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "preferredChannelBandwidth",
                          Number(e.target.value) || 0,
                        )
                      }
                    />
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Active Channel
                    </label>
                    <input
                      className="w-full bg-input text-text px-4 rounded-md text-md pl-[20px]"
                      value={config?.config?.prefChannel || ""}
                      // onChange={(e) => handleStationConfigChange("prefChannel", e.target.value)}
                      disabled
                    />
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Satellite Density
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      disabled
                      value={config?.config?.satelliteDensity ?? ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "satelliteDensity",
                          e.target.value === "" ? null : Number(e.target.value),
                        )
                      }
                    >
                      <option value="">Select Density</option>
                      {satelliteDensityOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Auto Tx Antenna Status
                    </label>
                    <input
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.txAntennaStatus || ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "txAntennaStatus",
                          Number(e.target.value) || 0,
                        )
                      }
                      disabled
                    />
                  </div>

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Rx Antenna Status
                    </label>

                    <div className="flex flex-row gap-4">
                      {["A1", "A2", "A3"].map((antenna) => {
                        const selected = getSelectedAntennas(
                          config?.config?.rxAntennas,
                        );

                        return (
                          <label
                            key={antenna}
                            className="flex items-center gap-2 text-text"
                          >
                            <input
                              type="checkbox"
                              checked={selected.includes(antenna)}
                              onChange={(e) =>
                                handleRxAntennaChange(antenna, e.target.checked)
                              }
                              className="w-5 h-5 accent-blue-500"
                            />
                            {antenna}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </form>
            )}

            {configTab === "advanced" && (
              <form className="flex flex-col margin-auto gap-12 justify-center mr-[48px] mt-2">
                <div className="flex flex-col gap-2 w-[500px] m-auto justify-center content-center">
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      DDRS Status
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.DDRSstatus ?? ""}
                       onChange={(e) =>
                        handleStationConfigChange(
                          "DDRSstatus",
                          e.target.value === "" ? null : (e.target.value),
                        )
                      }
                      // onChange={(e) => setDdrsStatus(Number(e.target.value))}
                    >

                      {radioStatusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Data Streams
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.dataStreams ?? ""}
                       onChange={(e) =>
                        handleStationConfigChange(
                          "dataStreams",
                          e.target.value === "" ? null : (e.target.value),
                        )
                      }
                      
                    >

                      {dataStreamsOptions.map((opt) => (
                        <option key={opt.value} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                   {config?.config?.DDRSstatus === "1" &&  <div>

                  {config?.config?.dataStreams === "1" && (
                    <div className="flex gap-1">
                      <label className="w-full text-text mb-1 block">
                        DDRS Maximum Data Rate
                      </label>
                      <select
                        className="w-full bg-input text-text px-4 rounded-md text-md"
                        value={config?.config?.DDRSmaxDataRate ?? ""}
                        onChange={(e) =>
                          handleStationConfigChange(
                            "DDRSmaxDataRate",
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                          )
                        }
                      >

                        {getDdrsOptions().map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {config?.config?.dataStreams === "1" && (
                    <div className="flex gap-1 pt-[10px]">
                      <label className="w-full text-text mb-1 block">
                        DDRS Minimum Data Rate
                      </label>

                      <select
                        className="w-full bg-input text-text px-4 rounded-md text-md"
                        value={config?.config?.DDRSminDataRate ?? ""}
                        onChange={(e) =>
                          handleStationConfigChange(
                            "DDRSminDataRate",
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                          )
                        }
                      >

                        {getDdrsOptions().map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                     {config?.config?.dataStreams === "2" && (
                    <div className="flex gap-1">
                      <label className="w-full text-text mb-1 block">
                        DDRS Maximum Data Rate
                      </label>
                      <select
                        className="w-full bg-input text-text px-4 rounded-md text-md"
                        value={config?.config?.DDRSmaxDataRate ?? ""}
                        onChange={(e) =>
                          handleStationConfigChange(
                            "DDRSmaxDataRate",
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                          )
                        }
                      >

                        {getDdrsOptions().map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {config?.config?.dataStreams === "2" && (
                    <div className="flex gap-1 mt-[10px]">
                      <label className="w-full text-text mb-1 block">
                        DDRS Minimum Data Rate
                      </label>

                      <select
                        className="w-full bg-input text-text px-4 rounded-md text-md"
                        value={config?.config?.DDRSminDataRate ?? ""}
                        onChange={(e) =>
                          handleStationConfigChange(
                            "DDRSminDataRate",
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                          )
                        }
                      >

                        {getDdrsOptions().map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                   {config?.config?.dataStreams === "3" && (
                    <div className="flex gap-1">
                      <label className="w-full text-text mb-1 block">
                        DDRS Minimum Data Rate
                      </label>

                      <select
                        className="w-full bg-input text-text px-4 rounded-md text-md"
                        value={config?.config?.DDRSminDataRate ?? ""}
                        onChange={(e) =>
                          handleStationConfigChange(
                            "DDRSminDataRate",
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                          )
                        }
                      >

                        {getDdrsOptions().map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  </div>}

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      ATPC Status
                    </label>
                    <select
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.ATPCstatus ?? ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "ATPCstatus",
                          e.target.value === "" ? null : e.target.value,
                        )
                      }
                    >
                      <option value="">Select Channel</option>

                      {radioStatusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Tx Rate
                    </label>
                    <input
                      className="w-full bg-input text-text px-4 rounded-md text-md"
                      value={config?.config?.txRate || ""}
                      onChange={(e) =>
                        handleStationConfigChange(
                          "txRate",
                          Number(e.target.value) || 0,
                        )
                      }
                      disabled
                    />
                  </div>

                  <div className="flex gap-1">
                    <label className="w-full text-text mb-1 block">
                      Tx Antenna Status
                    </label>
                    <div className="flex flex-row gap-4">
                      {["A1", "A2", "A3"].map((antenna) => {
                        const selected = getTxSelectedAntennas(
                          config?.config?.txAntennas,
                        );

                        return (
                          <label
                            key={antenna}
                            className="flex items-center gap-2 text-text"
                          >
                            <input
                              type="checkbox"
                              checked={selected.includes(antenna)}
                              onChange={(e) =>
                                handleTxAntennaChange(antenna, e.target.checked)
                              }
                              className="w-5 h-5 accent-blue-500"
                            />
                            {antenna}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </form>
            )}

            <div className="flex justify-center gap-4 mt-4">
              <div>
                {/* <button
                  type="button"
                  className={`text-white font-semibold px-6 py-2 rounded-md shadow
                  ${
                    saveLoading
                      ? "bg-buttonSecondary cursor-not-allowed"
                      : "bg-buttonSecondary from-cyan-400 to-blue-500"
                  }
                  ${!isChanged ? "opacity-50 cursor-not-allowed" : ""}
                `}
                  onClick={handleSaveConfiguration}
                  disabled={!isChanged || saveLoading}
                >
                  {saveLoading ? "Saving..." : "Save"}
                </button> */}
                <button
                  type="button"
                  onClick={() => {
                        handleOpenConfigModal();
                        handleAuditLog("Station Radios", "Clicked on Save Configuration");
                      }}
                  disabled={!isChanged || loading || !hasAccess()}
                className={`text-white font-semibold px-6 py-2 rounded-md shadow
                    ${
                      !isChanged || !hasAccess()
                        ? "bg-buttonSecondary opacity-50 cursor-not-allowed"
                        : "bg-buttonPrimary hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2"
                    }`}
                >
                  Save
                </button>
              </div>

              <div>
                {/* <button
                  type="button"
                  className={`text-white font-semibold px-6 py-2 rounded-md shadow
                  ${
                    loading
                      ? "bg-buttonTertiary cursor-not-allowed"
                      : "bg-buttonTertiary hover:bg-buttonTertiary"
                  }
                  ${!canApply ? "opacity-50 cursor-not-allowed" : ""}
                `}
                  onClick={handleApplyConfiguration}
                  disabled={!canApply || loading}
                >
                  {loading ? "Applying..." : "Apply"}
                </button> */}
              </div>
            </div>
            {showConfigModal && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">

    <div className="bg-white rounded-lg shadow-xl w-[750px] max-h-[85vh] overflow-y-auto p-6 relative">

      {/* Close Button */}
      <button
        type="button"
        onClick={() =>{ setShowConfigModal(false);
          handleAuditLog("Station Radio Config popup", "Clicked on close button");
        }}
        className="absolute top-3 right-4 text-gray-500 hover:text-red-500 text-2xl font-bold"
      >
        &times;
      </button>

      <h2 className="text-xl font-bold text-text text-center mb-6">
        Configuration Changes
      </h2>

      <div className="grid grid-cols-2 gap-4">

        {/* Previous Configuration */}
        <div className="border border-red-400 rounded-md p-4">

          <h3 className="text-red-500 font-semibold mb-3">
            Previous
          </h3>

          {Object.keys(changedConfig).map((key) => (
            <div
              key={key}
              className="flex flex-col border-b border-gray-300 py-2"
            >
              <span className="text-text font-medium">
                {key}
              </span>

              <span className="text-text break-all">
                {/* {originalConfig?.config?.[key] ?? "N/A"} */}
                {getConfigLabel(key, originalConfig?.config?.[key])}
              </span>
            </div>
          ))}

        </div>

        {/* Modified Configuration */}
        <div className="border border-green-400 rounded-md p-4">

          <h3 className="text-green-500 font-semibold mb-3">
            Modified
          </h3>

          {Object.keys(changedConfig).map((key) => (
            <div
              key={key}
              className="flex flex-col border-b border-gray-300 py-2"
            >
              <span className="text-text font-medium">
                {key}
              </span>

              <span className="text-green-500 break-all">
                {/* {changedConfig[key] ?? "N/A"} */}
                {getConfigLabel(key, changedConfig[key])}
              </span>
            </div>
          ))}

        </div>

      </div>

      <div className="flex items-center justify-center gap-2 mb-5 mt-[27px]">

        <input
            type="checkbox"
            id="confirmApply"
            checked={isApplyConfirmed}
            onChange={(e) => setIsApplyConfirmed(e.target.checked)}
            className="w-4 h-4 accent-cyan-500 cursor-pointer mb-[15px]"
        />

        <label
            htmlFor="confirmApply"
            className="text-text text-sm cursor-pointer"
        >
            You have unapplied changes. Would you like to apply the new configuration or revert to the previous settings?
        </label>

    </div>

      {/* Buttons */}
      <div className="flex justify-center gap-4 mt-8">

        <button
          type="button"
          disabled={!hasAccess()}
          onClick={() => {
            handleResetConfiguration();
            setIsApplyConfirmed(false);
            handleAuditLog("Station Device configuration", "Clicked Reset");
          }}  
          className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-md"
        >
          Reset
        </button>

        <button
          type="button"
          onClick={() => {
            handleConfirmSave();
            handleAuditLog("Station Radios configuration", "Applied Configuration");
          }}

          disabled={!isApplyConfirmed || loading || !hasAccess()}
          className={`text-white font-semibold px-6 py-2 rounded-md shadow
            ${
              !isApplyConfirmed || loading ||!hasAccess()
                ? "bg-buttonSecondary opacity-50 cursor-not-allowed"
                : "bg-buttonPrimary hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2"
            }`}
        >
          {loading ? "Applying..." : "Apply"}
        </button>

      </div>

    </div>
  </div>
)}

          </>
        )}

        {activeTab === "Connectivity" && (
          <>
            <div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6"></div>
              <div className="rounded-xl">
                <div className="flex gap-6 w-full"></div>

                <div className="flex gap-8 w-full">
                  {/* Train Radio Details */}
                  <div className="flex-1">
                    <h1 className="font-semibold text-text text-1xl mb-2 mt-4">
                      {/* Cab Radio Details */}
                    </h1>

                    <div>
                      <label className="block text-text mb-1 mt-1">
                        System Name 
                         <span className="pl-[84px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.systemName}{" "}
                        </span>
                      </label>
                      {/* <label className="block text-text mb-2 mt-4">
                        Up Time :{" "}
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.sysUpTime}
                        </span>
                      </label> */}
                      {/* <label className="block text-text mb-2 mt-4">
                        Signal(dBm) :{" "}
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.signal1}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-2 mt-4">
                        Noise (dBm) :{" "}
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.noiseLevel}{" "}
                        </span>
                      </label> */}
                      <label className="block text-text mb-1 mt-1">
                        Radio Mode 
                         <span className="pl-[97px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.radioMode}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Hardware Version 
                         <span className="pl-[54px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.hardwareVersion}{" "}
                        </span>
                      </label>
                      {/* <label className="block text-text mb-1 mt-1">
                        Serial Number :{" "}
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.serialNumber}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Firmware Version :{" "}
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.firmwareVersion}{" "}
                        </span>
                      </label> */}
                      <label className="block text-text mb-1 mt-1">
                        Ethernet MAC 
                         <span className="pl-[82px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.EthernetMAC}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Wireless MAC 
                         <span className="pl-[84px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.WiFiMAC}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Station Name 
                          <span className="pl-[85px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.stationname}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Associated IP Address 
                        <span className="pl-[25px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.associatedipaddr}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Associated MAC Address 
                        <span className="pl-[5px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.associatedmacaddr}{" "}
                        </span>
                      </label>
                    </div>

                  
                  </div>

                  {/* Cab Radio Details */}
                  <div className="flex-1">
                    <h1 className="text-text font-bold text-1xl mb-1 mt-1">
                      Wireless Details
                    </h1>

                    <div>
                      <label className="block text-text mb-1 mt-1">
                        Network Name 
                         <span className="pl-[127px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {config?.config?.networkName}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Up Time 
                         <span className="pl-[177px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.sysUpTime}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Country 
                         <span className="pl-[179px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.country}{" "}
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        BandWidth 
                         <span className="pl-[157px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.bandwidth}MHz
                        </span>
                      </label>
                      <label className="block text-text mb-1 mt-1">
                        Operating Channel ( Frequency ) 
                           <span className="pl-[5px] pr-[4px]">{" "} :{" "} </span>
                        <span className="text-lg font-bold">
                          {" "}
                          {config?.config?.channel} ({" "}
                          {config?.config?.frequency} ){" "}
                        </span>
                      </label>
                    </div>

                  </div>
                </div>
              </div>

              <div className="w-full border border-gray-400 rounded-lg p-3 mt-[18px]">
  <div className="grid grid-cols-2 gap-8 h-full">

    {/* Left Side */}
    <div className="border-r border-gray-300 pr-6">
       <h2 className="text-lg font-bold mb-2 text-center">Local</h2>

     {/* Noise */}
<div className="grid grid-cols-[80px_100px_75px_100px] items-center gap-4 mb-6">
  <span className="font-semibold">Noise</span>

  <span className="text-left">A1 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.local_noise1 ?? 0}</span>

  <span className="text-left">A2 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.local_noise2 ?? 0}</span>
</div>

{/* Signal */}
<div className="grid grid-cols-[80px_100px_75px_100px] items-center gap-4">
  <span className="font-semibold">Signal</span>

  <span className="text-left">A1 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.local_signal1 ?? 0}</span>

  <span className="text-left">A2 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.local_signal2 ?? 0}</span>
</div>

  <div className="grid grid-cols-[80px_100px_75px_100px] items-center gap-4 mt-[5px]">
                       <span className="font-semibold">SNR  </span>

                        <div className="flex flex-col">
    <span>
      A1 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring?.local_snr1 ?? 0}
      {monitoring?.local_snr1 != null ? " dB" : ""}
    </span>
  </div>

  <div className="flex flex-col">
    <span>
      A2 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring?.local_snr2 ?? 0}
      {monitoring?.local_snr2 != null ? " dB" : ""}
    </span>
  </div>

                    <div className="flex flex-row items-center gap-2">
                      <SignalStrength value={monitoring?.local_snr || 0} />
                  </div>
                  </div>
    </div>

    {/* Right Side */}
    <div className="pl-2">
       <h2 className="text-lg font-bold mb-2 text-center">Remote</h2>

     {/* Noise */}
<div className="grid grid-cols-[80px_100px_75px_100px] items-center gap-4 mb-6">
  <span className="font-semibold">Noise</span>

  <span className="text-left">A1 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.remote_noise1 ?? 0}</span>

  <span className="text-left">A2 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.remote_noise2 ?? 0}</span>
</div>

{/* Signal */}
<div className="grid grid-cols-[80px_100px_75px_100px] items-center gap-4">
  <span className="font-semibold">Signal</span>

  <span className="text-left">A1 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.remote_signal1 ?? 0}</span>

  <span className="text-left">A2 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring.remote_signal2 ?? 0}</span>
</div>


  <div className="grid grid-cols-[80px_100px_75px_100px] items-center gap-4  mt-[5px]">
                       <span className="font-semibold">SNR  </span>

                        <div className="flex flex-col">
                        <span>
                          A1 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring?.remote_snr1 ?? 0}
                          {monitoring?.remote_snr1 != null ? " dB" : ""}
                        </span>
                      </div>

                      <div className="flex flex-col">
                        <span>
                          A2 <span className="pr-[4px]">{" "} :{" "} </span> {monitoring?.remote_snr2 ?? 0}
                          {monitoring?.remote_snr2 != null ? " dB" : ""}
                        </span>
                       </div>

                    <div className="flex flex-row items-center gap-2">
                      <SignalStrength value={monitoring?.remote_snr || 0} />
                  </div>
                  </div>
                  </div>

                </div>
              </div>

              <div className="flex justify-center mt-[20px]">
                <button
                  type="button"
                  onClick={() =>{
                    handleAuditLog("Station Radios", "Clicked on Troubleshoot");
                    navigate("/station-radios/troubleshoot", {
                      state: {
                        state: {
                          selectedStation,
                          deviceData,
                          deviceInfo,
                        },
                      },
                    })
                  }
                  }
                  className="bg-buttonPrimary from-cyan-400 to-blue-500
                      text-white font-semibold px-6 py-2 rounded-md shadow"
                >
                  Troubleshoot
                </button>
              </div>
              {/* Static Device Summary below live metrics */}
              <div className="flex justify-end mb-2">
                {isBackendConnected && sessionId && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const refreshed =
                          await apiService.refreshSession(sessionId);
                        setSummaryExtras({
                          sysDescr: refreshed.sysDescr,
                          sysUpTime: refreshed.sysUpTime,
                          system_name: refreshed.system_name,
                        });
                        if (refreshed.system_name) {
                          setConfig((prev) => ({
                            ...prev,
                            systemName: refreshed.system_name,
                          }));
                        }
                      } catch (e) {
                        console.warn("Refresh failed", e);
                      }
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1 rounded-md flex items-center gap-2"
                  >
                    {/* <RefreshCw size={14} /> Refresh Summary */}
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === "Firmware" && (
          <div>
            <div className="bg-buttonPrimary rounded-xl p-6 mb-8">
              <div className="min-w-full">
                <div className="bg-white/10 backdrop-blur-md border border-buttonPrimary rounded-2xl  overflow-hidden">
                  <div className="">
                    <table className="min-w-full text-left">
                      <thead>
                        <tr className="bg-blue-900/40 text-text text-sm tracking-wider font-medium">
                          <th className="px-6 py-3 text-sm "></th>
                          <th className="px-6 py-3 text-sm ">File Name</th>
                          <th className="px-6 py-3 text-sm ">
                            Firmware Version
                          </th>
                          <th className="px-6 py-3  text-sm text-center">
                            Status
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {deviceTableData.length ? (
                          deviceTableData.map((row, index) => {
                            const isSelected = selectedRows.some(
                              (item) => item.filename === row.filename,
                            );

                            const canUpgrade =
                              row.status === "upgrade" && isSelected;

                            return (
                              <tr
                                key={index}
                                className="border-t border-buttonPrimary hover:bg-white/5 transition"
                              >
                                <td className="px-6 py-4 text-center">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    disabled={[
                                      "downloading",
                                      "upgrading",
                                      "upgraded",
                                    ].includes(row.status)}
                                    onChange={() => handleCheckboxToggle(row)}
                                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                                  />
                                </td>

                                <td className="px-6 py-4 text-text font-medium text-sm">
                                  {row.filename}
                                </td>

                                <td className="px-6 py-4 text-text text-sm">
                                  {row.firmware || "N/A"}
                                </td>

                                <td className="p-3 text-center">
                                  {row.status === "download" && (
                                    <button
                                      onClick={() =>{
                                        handlePushFirmware(row.filename, index)
                                        handleAuditLog("Firmware", `Download Firmware: ${row.filename}`);
                                      }}
                                      disabled={!hasAccess()}
                                      className={`px-4 py-1.5 rounded-full text-sm font-semibold text-white ${
                                        !hasAccess()
                                          ? "bg-buttonSecondary opacity-50 cursor-not-allowed"
                                          : "bg-blue-600 hover:bg-blue-700"
                                      }`}
                                    >
                                      Download
                                    </button>
                                  )}

                                  {row.status === "downloading" && (
                                    <span className="bg-gray-400/20 text-gray-200 px-4 py-1.5 rounded-full">
                                      Downloading...
                                    </span>
                                  )}

                                  {row.status === "upgrade" && (
                                    <button
                                      disabled={
                                        !hasAccess() ||
                                        !selectedRows.some(
                                          (r) => r.filename === row.filename,
                                        )
                                      }
                                      onClick={() =>{
                                        handleFirmwareUpgrade(row, index)
                                        handleAuditLog("Firmware", `Firmware upgrade button clicked`);
                                      }}
                                      className={`px-4 py-1.5 rounded-full text-sm font-semibold transition
                                    ${
                                       !hasAccess() ||
                                      selectedRows.some(
                                        (r) => r.filename === row.filename,
                                      )
                                        ? "bg-blue-600 text-white hover:bg-blue-700"
                                        : "bg-gray-500 text-gray-300 cursor-not-allowed"
                                    }`}
                                    >
                                      Upgrade
                                    </button>
                                  )}

                                  {row.status === "upgrading" &&
                                    upgradingRowIndex === index && (
                                      <div className="flex flex-col items-center gap-2">
                                        <span className="px-4 py-1.5 rounded-full text-sm font-semibold bg-yellow-400/20 text-yellow-300">
                                          Upgrading… {upgradePercent}%
                                        </span>

                                        <div className="w-full max-w-[140px] bg-gray-300 rounded-full h-2">
                                          <div
                                            className="bg-green-400 h-2 rounded-full transition-all duration-300 ease-out"
                                            style={{
                                              width: `${upgradePercent || 0}%`,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    )}

                                  {row.status === "current" && (
                                     <div className="flex items-center gap-2 whitespace-nowrap">
                                    <span className="text-green-400 font-semibold">
                                      Current
                                    </span>
                                     <button
                                      disabled={
                                         !hasAccess() ||
                                        !selectedRows.some(
                                          (r) => r.filename === row.filename,
                                        )
                                      }
                                      onClick={() =>{
                                        handleFirmwareUpgrade(row, index)
                                        handleAuditLog("Firmware", `Firmware upgrade retry button clicked`);
                                     }}
                                      className={`px-4 py-1.5 rounded-full text-sm font-semibold transition
                                    ${
                                       !hasAccess() ||
                                      selectedRows.some(
                                        (r) => r.filename === row.filename,
                                      )
                                        ? "bg-blue-600 text-white hover:bg-blue-700"
                                        : "bg-gray-500 text-gray-300 cursor-not-allowed"
                                    }`}
                                    >
                                      <i className="fa-solid fa-rotate-right text-sm"></i>
                                    </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td
                              colSpan="4"
                              className="px-6 py-10 text-center text-text"
                            >
                              No firmware data found
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="bg-blue-900/60 rounded-xl p-6 mt-4">
                <div
                  id="upgradeLogsBox"
                  className="max-h-56 overflow-auto rounded-md"
                  style={{ background: "#0f172a" }}
                >
                  {upgradeLogs.length === 0 ? (
                    <div className="text-blue-300 text-center py-4">
                      Waiting for logs…
                    </div>
                  ) : (
                    upgradeLogs.map((log, idx) => (
                      <div
                        key={idx}
                        className="text-blue-100 text-sm px-3 py-2 border-b border-white/10"
                      >
                        {log}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "Logs" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="text-text text-lg font-semibold">System Logs</div>
              <div className="flex gap-2">
                 <button 
                  onClick={() => {handleDownloadStationLogs();
                    handleAuditLog("Station Radios", "Download logs button clicked");
                  }}
                   disabled={loadingLogRefresh}
                  className="bg-buttonPrimary hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2">
                    <Download size={18} />
                     {loadingLogRefresh ? "Downloading..." : "Download Logs"}
                  </button>
                <button
                  onClick={() => {fetchLogs();
                    handleAuditLog("Station Radios", "Refresh button clicked in Station Logs");
                  }}
                  disabled={loadingRefresh}
                  className="bg-buttonPrimary hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-md flex items-center gap-2"
                >
                  {loadingRefresh ? (
                    <Loader size={18} className="animate-spin" />
                  ) : (
                    <RefreshCcw size={18} />
                  )}
                  Refresh
                </button>
              </div>
            </div>
            <div className="bg-buttonPrimary rounded-xl p-4">
              {loadingRefresh ? (
                <div className="text-text text-center py-8 flex items-center justify-center gap-2">
                  <Loader className="animate-spin" size={20} />
                  Loading logs...
                </div>
              ) : logs.length === 0 ? (
                <div className="text-text text-center py-8">
                  No logs available.
                </div>
              ) : (
                <div>
                  {/* Optional: a contained scroll area for long logs page to avoid page jump */}
                  <div
                    className="max-h-[60vh] overflow-auto rounded-md"
                    ref={activeTab === "Logs" ? logsContainerRef : null}
                    onScroll={
                      activeTab === "Logs" ? handleLogsScroll : undefined
                    }
                    style={{ background: "#0f172a" }}
                  >
                    {logs.map((log, idx) => (
                      <div
                        key={idx}
                        className=" font-mono text-sm mb-1 px-2 rounded"
                        style={{
                          background: "transparent",
                          color:
                            log.type === "WARN"
                              ? "#facc15"
                              : log.type === "INFO"
                                ? "#22d3ee"
                                : "#fff",
                          // borderLeft:
                          //   log.type === "WARN"
                          //     ? "4px solid #facc15"
                          //     : log.type === "INFO"
                          //       ? "4px solid #22d3ee"
                          //       : "none",
                        }}
                      >
                        {/* <span className="text-blue-300">{log.time}</span>{' '}
                        <span className={log.type === 'WARN' ? 'text-yellow-400' : log.type === 'INFO' ? 'text-cyan-400' : 'text-white'}>
                          {log.type}
                        </span>  */}
                        {/* {log.message} */}
                        {typeof log === "object" ? log.message : log.toString()}
                      </div>
                    ))}
                    <div ref={activeTab === "Logs" ? logsEndRef : null} />
                  </div>

                  {/* <div className="flex items-center justify-end gap-3 mt-2 text-xs text-blue-200">
                    <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                      <input type="checkbox" className="accent-cyan-400" checked={followTail} onChange={(e) => setFollowTail(e.target.checked)} />
                      Follow live
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const el = logsContainerRef.current;
                        if (el) { el.scrollTop = el.scrollHeight; }
                        setFollowTail(true);
                      }}
                      className="px-2 py-1 rounded bg-blue-700 text-white hover:bg-blue-600"
                      title="Jump to bottom"
                    >
                      Jump to bottom
                    </button>
                  </div> */}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
 {showSettings && (
        <SettingsPanel
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
    {dowloadStatusPopup && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
    <div className="bg-card rounded-2xl shadow-2xl p-8 w-[350px] text-center">

      <h2 className="text-xl font-bold text-text mb-3">
        {downloadMessage.includes("successfully")
          ? "Download Successful!"
          : "Download Failed!"}
      </h2>

      <p className="text-text text-sm mb-6">
        {downloadMessage}
      </p>

      <button
        onClick={() => setDowloadStatusPopup(false)}
        className="bg-buttonPrimary text-white px-8 py-2 rounded-lg"
      >
        OK
      </button>

    </div>
  </div>
)}
    </>
  );
};
export default StationRadiosSummary;
