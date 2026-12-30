import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import apiService from '../services/apiService';
import transcoderService from '../services/transcoderService';
import { hasAccess, logout } from '../utlis/authUtils';
import { handleAuditLog } from '../utlis/authUtils';

function SynicView() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginData = location.state?.loginData;

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [discoveryError, setDiscoveryError] = useState('');
  const [checkSyncResult, setCheckSyncResult] = useState(null);
  // const [checkTdmStatus,setCheckTdmStatus] = useState([]);
  const [showConfigSyncPopup, setShowConfigSyncPopup] = useState(false);
  const [selectedDeviceType, setSelectedDeviceType] = useState("");
  const [selectedDirection, setSelectedDirection] = useState("");
  // const [selectedStation, setSelectedStation] = useState("");
  const [trainCab, setTrainCab] = useState("");
  const [configDeviceList, setConfigDeviceList] = useState([]);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [stations, setStations] = useState([
      { label: "Loading stations...", value: "" },
    ]);
  const [selectedStation, setSelectedStation] = useState("");
  const userData = JSON.parse(localStorage.getItem("userData"));


    useEffect(() => {
    const fetchStations = async () => {
      try {
        const data = await apiService.getStations();
        setStations([
          { label: "Select Station", value: "" },
          ...data.map((station) => ({
            label: station.name,
            value: station.id,
          })),
        ]);
      } catch (err) {
        setDiscoveryError("Failed to load stations: " + err.message);
      }
    };

    fetchStations();
  }, []);

useEffect(() => {
    const fetchCheckSync = async () => {
      try {
        const result = await apiService.getCheckSync();
        setCheckSyncResult(result);
      } catch (err) {
        console.error("Check sync failed:", err);
      }
    };
    fetchCheckSync();
  }, []);



  const handleLogout = () => {
    logout();
    sessionStorage.removeItem("demo_auth");
    navigate("/login", { replace: true });
    window.location.reload();
  };


    const handleSyncAll = async () => {
      setIsSyncing(true);
      setSyncSuccess(false);
      setDiscoveryError('');
      const userData = JSON.parse(localStorage.getItem("userData") || "{}");
      const username = userData.username;

      let nodesRes = null;
      let facilitiesRes = null;

      try {
        [nodesRes, facilitiesRes] = await Promise.all([
          apiService.syncNodes(),
          apiService.syncFacilities(),
          apiService.syncFirmware(),
          apiService.syncAuditLogs(username),
        ]);
      } catch (err) {
        setDiscoveryError("Sync failed: " + err.message);
      }

      try {
        const checkResult = await apiService.getCheckSync();
        setCheckSyncResult(checkResult);
      } catch (err) {
        setDiscoveryError(prev => prev ? prev + " | CheckSync failed" : "CheckSync failed");
      }

      const nodesStatus = nodesRes?.status === 'updated' || nodesRes?.status === 'ok';
      const facilitiesStatus = facilitiesRes?.status === 'updated' || facilitiesRes?.status === 'ok';

      if (nodesStatus && facilitiesStatus) {
        setSyncSuccess(true);
        setDiscoveryError('');
      } else {
        setSyncSuccess(false);
        if (!discoveryError) {
          setDiscoveryError("Sync failed: one or more endpoints returned error");
        }
      }

      setIsSyncing(false);
    };

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate("/dashboard", { replace: true });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary">
     <div className="fixed top-0 right-0 p-4 z-10 flex items-center gap-2">

        <span className="text-text font-bold text-md capitalize">
          {userData?.role || "User"}
        </span>
         <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold uppercase">
          {userData?.role?.charAt(0) || "U"}
        </div>

        <button
          className="text-text hover:text-blue-500 transition ml-2"
          onClick={handleLogout}
          title="Logout"
        >
          <i className="fa fa-sign-out fa-2x accentColor"></i>
        </button>

      </div>


      <div className="w-full max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-text mb-2 drop-shadow">
            MetroEMS Dashboard
          </h1>
          <div className="text-text text-lg font-medium drop-shadow">
            Metro Element Management System
          </div>
        </div>

        <div className="flex justify-center">
          <form
            onSubmit={handleSubmit}
            className="bg-card backdrop-blur-md rounded-2xl shadow-2xl p-8 w-full max-w-[513px] min-w-[513px]"
          >
            <div className="flex items-center justify-end gap-2 px-3 py-1.5">
              <span
                  className={`w-2 h-2 rounded-full ${
                    loginData?.status === "success"
                      ? "bg-green-500"
                      : "bg-red-500"
                  }`}
                ></span>
              <span className="text-black font-semibold text-xs">
                TDM Server
              </span>

              <span
                className={`font-semibold text-xs px-3 py-1.5 rounded-full ${
                  loginData?.status === "success"
                    ? "bg-green-100 text-green-700"
                    : "text-red-600"
                }`}
              >
                {loginData?.status === "success" ? "Connected" : "Not Connected"}
              </span>
            </div>


            <div className="flex items-center justify-between mb-3">
              <h3 className="text-2xl font-bold text-text">Data Sync</h3>

              <button
                type="button"
               onClick={async () => {
                  await Promise.all([
                    handleSyncAll(),
                    handleAuditLog("SyncicView", "Data Sync")
                  ]);
                }}
                disabled={!hasAccess()}
                 className={`flex items-center gap-2 px-4 py-2 rounded-lg
                text-white text-sm font-semibold transition shadow-md
                ${
                  !hasAccess()
                    ? "bg-buttonSecondary from-cyan-400 to-blue-500 opacity-50 cursor-not-allowed"
                    : "bg-buttonPrimary hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2"
                }`}
              >
                <RefreshCw size={16} className={isSyncing ? "animate-spin" : ""} />
                {isSyncing ? "Global Syncing..." : "Global Sync"}
              </button>
              
            </div>
            <div className="flex items-center justify-end mb-3">
               <button
                type="button"
                disabled={!hasAccess()}
                onClick={() =>{ setShowConfigSyncPopup(true);handleAuditLog("SyncicView", "Config Data Sync");}}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg
                  text-white text-sm font-semibold transition shadow-md
                  ${
                    !hasAccess()
                      ? "bg-buttonSecondary from-cyan-400 to-blue-500 opacity-50 cursor-not-allowed"
                      : "bg-buttonPrimary hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2"
                  }`}
              >
                {/* <RefreshCw size={16} className={isSyncing ? "animate-spin" : ""} /> */}
                Config Sync
              </button>
            </div>
            <div className="flex justify-between items-center w-full">
             <div>
              </div>
            <h3 className="text-text text-sm">Last Sync Time : {checkSyncResult?.time || ""}</h3>
              </div>
            {discoveryError && (
              <div className="text-red-600 mb-4">
                {discoveryError}
              </div>
            )}

            {syncSuccess && (
              <div className="text-green-600 mb-2 font-semibold pt-[19px] text-center">
                Sync completed successfully!
              </div>
            )}

            <button
              type="submit"
              // disabled={!syncSuccess}
              disabled={checkSyncResult?.sync}
              onClick={() => handleAuditLog("SyncicView", "Clicked Next")}
              className={`mt-8 w-full bg-buttonSecondary
                          hover:from-cyan-500 hover:to-blue-600
                          text-white font-semibold py-3 rounded-xl
                          transition disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              Next
            </button>
          </form>
        </div>
      </div>
      {showConfigSyncPopup && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">

    <div className="bg-card rounded-2xl shadow-2xl p-6 w-[650px] max-h-[90vh] overflow-y-auto">

      {/* Header */}
      <div className="flex justify-between items-center mb-6 border-b border-gray-600 pb-3">
        <h2 className="text-2xl font-bold text-text">
          Config Download
        </h2>

        <button
          onClick={() =>{ setShowConfigSyncPopup(false);setSelectedDeviceType("")}}
          className="text-text hover:text-red-400 text-xl"
        >
          ✕
        </button>
      </div>

      {/* Device Type */}
      <div className="mb-5">
        <label className="block text-text font-semibold mb-2">
          Device Type
        </label>

        <select
          value={selectedDeviceType}
          onChange={(e) => {
            setSelectedDeviceType(e.target.value);
            setSelectedStation("");
            setSelectedDirection("");
            setTrainCab("");
            setConfigDeviceList([]);
          }}
          className="w-full border border-[hsl(205.5deg_75%_68.63%_/_1)] rounded-lg px-4 py-2 bg-card text-text"

        >
          <option value="">Select Device Type</option>
          <option value="Station Radio">Station Radio</option>
          <option value="Train Radio">Train Radio</option>
          <option value="Encoder">Encoder</option>
          <option value="Transcoder">Transcoder</option>
          <option value="OBC">OBC</option>
          <option value="IO BOX">IO BOX</option>
        </select>
      </div>

      {/* Station Radio / Train Radio / Encoder */}
      {["Station Radio", "Transcoder", "Encoder"].includes(selectedDeviceType) && (
        <div className="grid grid-cols-2 gap-4 mb-5">
          <div>
            <label className="block text-text font-semibold mb-2">
              Station Name
            </label>
             <select
                    id="selectedStation"
                    name="selectedStation"
                    value={selectedStation}
                    onChange={(e) => {
                      setSelectedStation(e.target.value);
                    }}
                    className="w-full border border-[hsl(205.5deg_75%_68.63%_/_1)] rounded-lg px-4 py-2 bg-card text-text"
                  >
                     <option value="" disabled>
                      Select Station
                    </option>
                     <option value="All" className="bg-card text-text">
                    All
                  </option>
                    {stations.map((station) => (
                      <option
                        key={station.value}
                        value={station.value}
                        className="bg-card text-text"
                      >
                        {station.label}
                      </option>
                    ))}
                  </select>
          </div>
          <div>
            <label className="block text-text font-semibold mb-2">
              Direction
            </label>

            <select
              value={selectedDirection}
              onChange={(e) => setSelectedDirection(e.target.value)}
              className="w-full border border-[hsl(205.5deg_75%_68.63%_/_1)] rounded-lg px-4 py-2 bg-card text-text"
            >
               <option value="" disabled>
                  Select Direction
                </option>
              <option value="All">All</option>
              <option value="SB">SB</option>
              <option value="NB">NB</option>
            </select>
          </div>

        </div>
      )}

      {/* Train Radio / OBC / IO BOX */}
      {["Train Radio", "OBC", "IO BOX"].includes(selectedDeviceType) && (
        <div className="mb-5">

          <label className="block text-text font-semibold mb-2">
            Train Number
          </label>

          <input
            type="text"
            value={trainCab}
            onChange={(e) => setTrainCab(e.target.value)}
            placeholder="Enter Train Number"
            className="w-full border border-[hsl(205.5deg_75%_68.63%_/_1)] rounded-lg px-4 py-2 bg-card text-text"
          />

        </div>
      )}

      {/* Device Table */}
      {/* {selectedDeviceType && (
        <div className="mb-6">

          <h3 className="text-text font-semibold mb-3">
            Device List
          </h3>

          <div className="overflow-x-auto rounded-lg border border-gray-600">

            <table className="w-full text-left">

              <thead>
                <tr className="bg-blue-900/50 text-text text-sm">
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Device Type</th>
                  <th className="px-4 py-3">MAC Address</th>
                </tr>
              </thead>

              <tbody>
                {configDeviceList.length > 0 ? (
                  configDeviceList.map((device, index) => (
                    <tr
                      key={index}
                      className="border-t border-gray-600 text-text text-sm"
                    >
                      <td className="px-4 py-3">
                        {device.ipAddress || "N/A"}
                      </td>

                      <td className="px-4 py-3">
                        {device.deviceType || "N/A"}
                      </td>

                      <td className="px-4 py-3">
                        {device.macAddress || "N/A"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="3"
                      className="text-center text-gray-400 py-6"
                    >
                      No devices found
                    </td>
                  </tr>
                )}
              </tbody>

            </table>

          </div>
        </div>
      )} */}

      {/* Footer */}
      <div className="flex justify-end gap-3">

        <button
          onClick={() =>{ setShowConfigSyncPopup(false);setSelectedDeviceType("")}}
          className="px-5 py-2 rounded-lg bg-gray-600 text-white hover:bg-gray-700"
        >
          Cancel
        </button>

        <button
          type="button"
          // onClick={handleDownloadSelectedConfig}
          disabled={!selectedDeviceType || configDeviceList.length === 0 || loadingConfig}
          className="flex items-center gap-2 px-6 py-2 rounded-lg bg-buttonPrimary text-white font-semibold hover:bg-blue-600 disabled:opacity-50"
        >
          {/* {loadingConfig ? (
            <Loader size={18} className="animate-spin" />
          ) : (
            <Download size={18} />
          )} */}

          Download
        </button>

      </div>

    </div>
  </div>
)}

    </div>
  );
}

export default SynicView;



