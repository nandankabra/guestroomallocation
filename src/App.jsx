import React, { useState, useEffect } from 'react';

// Initial structure for an empty hotel state
const initialHotelData = {
  hotelName: "My Event Allocation",
  floors: [
    {
      floorId: "floor-1",
      floorNumber: 1,
      rooms: []
    }
  ]
};

export default function App() {
  const [hotel, setHotel] = useState(() => {
    const saved = localStorage.getItem('hotel_allocation_data');
    return saved ? JSON.parse(saved) : initialHotelData;
  });

  // Modal and Filter states for Dashboard Drill-down
  const [filterModal, setFilterModal] = useState({ isOpen: false, type: null }); // 'vacant' or 'occupied'
  const [selectedFloorId, setSelectedFloorId] = useState(null);
  
  // Quick Add Form State
  const [allocationForm, setAllocationForm] = useState({
    isOpen: false,
    floorId: null,
    unitId: null,
    unitType: null, // 'room' or 'hall'
    bedId: null,
    guestName: '',
    contactNumber: ''
  });

  // Auto-save data to local storage on every mutation
  useEffect(() => {
    localStorage.setItem('hotel_allocation_data', JSON.stringify(hotel));
  }, [hotel]);

  // --- CORE STATE CALCULATIONS (DYNAMIC ANALYTICS) ---
  const totalFloors = hotel.floors.length;
  
  let totalRooms = 0;
  let totalHalls = 0;
  let totalBeds = 0;
  let occupiedBeds = 0;
  let vacantBeds = 0;

  // Track operational breakdowns per floor for drill-down tables
  const floorStats = hotel.floors.map(floor => {
    let fRooms = 0;
    let fHalls = 0;
    let fOccupied = 0;
    let fVacant = 0;

    floor.rooms.forEach(unit => {
      if (unit.type === 'room') fRooms++;
      if (unit.type === 'hall') fHalls++;
      
      unit.beds.forEach(bed => {
        if (bed.isOccupied) fOccupied++;
        else fVacant++;
      });
    });

    totalRooms += fRooms;
    totalHalls += fHalls;
    occupiedBeds += fOccupied;
    vacantBeds += fVacant;
    totalBeds += (fOccupied + fVacant);

    return {
      floorId: floor.floorId,
      floorNumber: floor.floorNumber,
      roomsCount: fRooms,
      hallsCount: fHalls,
      occupied: fOccupied,
      vacant: fVacant,
      totalFloorBeds: fOccupied + fVacant
    };
  });

  // --- MUTATION STATE ENGINES ---
  const addFloor = () => {
    setHotel(prev => {
      const nextFloorNum = prev.floors.length > 0 ? Math.max(...prev.floors.map(f => f.floorNumber)) + 1 : 1;
      return {
        ...prev,
        floors: [...prev.floors, { floorId: `floor-${Date.now()}`, floorNumber: nextFloorNum, rooms: [] }]
      };
    });
  };

  const removeFloor = () => {
    if (hotel.floors.length <= 1) return alert("You must have at least one floor.");
    if (window.confirm("Are you sure you want to remove the top floor? All room data on it will be lost.")) {
      setHotel(prev => ({
        ...prev,
        floors: prev.floors.slice(0, -1)
      }));
    }
  };

  const addUnit = (floorId, type) => {
    const unitNumber = prompt(`Enter ${type === 'room' ? 'Room Number' : 'Hall Name/Number'}:`);
    if (!unitNumber) return;

    setHotel(prev => ({
      ...prev,
      floors: prev.floors.map(floor => {
        if (floor.floorId !== floorId) return floor;
        return {
          ...floor,
          rooms: [
            ...floor.rooms,
            {
              unitId: `unit-${Date.now()}`,
              unitNumber,
              type,
              beds: []
            }
          ]
        };
      })
    }));
  };

  const addBed = (floorId, unitId) => {
    setHotel(prev => ({
      ...prev,
      floors: prev.floors.map(floor => {
        if (floor.floorId !== floorId) return floor;
        return {
          ...floor,
          rooms: floor.rooms.map(unit => {
            if (unit.unitId !== unitId) return unit;
            return {
              ...unit,
              beds: [...unit.beds, { bedId: `bed-${Date.now()}`, isOccupied: false, guestName: '', contactNumber: '' }]
            };
          })
        };
      })
    }));
  };

  const deleteBed = (floorId, unitId, bedId) => {
    if (!window.confirm("Delete this bed space permanently?")) return;
    setHotel(prev => ({
      ...prev,
      floors: prev.floors.map(floor => {
        if (floor.floorId !== floorId) return floor;
        return {
          ...floor,
          rooms: floor.rooms.map(unit => {
            if (unit.unitId !== unitId) return unit;
            return { ...unit, beds: unit.beds.filter(b => b.bedId !== bedId) };
          })
        };
      })
    }));
  };

  const handleAllocationSubmit = (e) => {
    e.preventDefault();
    setHotel(prev => ({
      ...prev,
      floors: prev.floors.map(floor => {
        if (floor.floorId !== allocationForm.floorId) return floor;
        return {
          ...floor,
          rooms: floor.rooms.map(unit => {
            if (unit.unitId !== allocationForm.unitId) return unit;
            return {
              ...unit,
              beds: unit.beds.map(bed => {
                if (bed.bedId !== allocationForm.bedId) return bed;
                return {
                  ...bed,
                  isOccupied: true,
                  guestName: allocationForm.guestName,
                  contactNumber: allocationForm.contactNumber
                };
              })
            };
          })
        };
      })
    }));
    setAllocationForm({ isOpen: false, floorId: null, unitId: null, bedId: null, guestName: '', contactNumber: '' });
  };

  const checkoutGuest = (floorId, unitId, bedId) => {
    if (!window.confirm("Check out this guest? Bed will be marked vacant.")) return;
    setHotel(prev => ({
      ...prev,
      floors: prev.floors.map(floor => {
        if (floor.floorId !== floorId) return floor;
        return {
          ...floor,
          rooms: floor.rooms.map(unit => {
            if (unit.unitId !== unitId) return unit;
            return {
              ...unit,
              beds: unit.beds.map(bed => {
                if (bed.bedId !== bedId) return bed;
                return { ...bed, isOccupied: false, guestName: '', contactNumber: '' };
              })
            };
          })
        };
      })
    }));
  };

  const downloadPDFReport = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans p-3 sm:p-6 md:p-8 print:bg-white print:p-0">
      
      {/* HEADER PANELS */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-5 mb-6 md:mb-8 print:mb-4 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">{hotel.hotelName}</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 print:hidden">Internal Management Dashboard & Room Matrix</p>
        </div>
        <button 
          onClick={downloadPDFReport}
          className="w-full md:w-auto flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-lg shadow-sm transition-all text-sm print:hidden"
        >
          <span>Download PDF Status Report</span>
        </button>
      </header>

      {/* DASHBOARD COUNTERS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 md:mb-8 print:hidden">
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Structural Scale</p>
          <p className="text-xl sm:text-2xl font-black text-gray-800 mt-1">{totalFloors} Floors</p>
          <p className="text-xs text-gray-500 mt-1">{totalRooms} Rooms | {totalHalls} Halls</p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Gross Capacity</p>
          <p className="text-xl sm:text-2xl font-black text-gray-800 mt-1">{totalBeds} Total Beds</p>
          <p className="text-xs text-gray-500 mt-1">Allocated for 300-500 Target</p>
        </div>
        <button 
          onClick={() => { setFilterModal({ isOpen: true, type: 'occupied' }); setSelectedFloorId(null); }}
          className="bg-emerald-50 hover:bg-emerald-100 text-left p-4 sm:p-5 rounded-xl border border-emerald-200 transition-all group cursor-pointer"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Occupied Spaces</p>
          <p className="text-xl sm:text-2xl font-black text-emerald-800 mt-1 group-hover:translate-x-1 transition-transform">{occupiedBeds} Beds Filled</p>
          <p className="text-xs text-emerald-600 mt-1 underline font-medium">Click to view Table breakdown ➔</p>
        </button>
        <button 
          onClick={() => { setFilterModal({ isOpen: true, type: 'vacant' }); setSelectedFloorId(null); }}
          className="bg-amber-50 hover:bg-amber-100 text-left p-4 sm:p-5 rounded-xl border border-amber-200 transition-all group cursor-pointer"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Vacant Inventories</p>
          <p className="text-xl sm:text-2xl font-black text-amber-800 mt-1 group-hover:translate-x-1 transition-transform">{vacantBeds} Beds Empty</p>
          <p className="text-xs text-amber-600 mt-1 underline font-medium">Click to view Table breakdown ➔</p>
        </button>
      </section>

      {/* CORE CONTROL SHEET & ARCHITECT BUILDER VIEW */}
      <main className="space-y-6 md:space-y-8 print:block">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 print:hidden">
          <h2 className="text-lg sm:text-xl font-bold text-gray-800">Hotel Layout Configuration</h2>
          <div className="flex w-full sm:w-auto gap-2">
            <button onClick={removeFloor} className="flex-1 sm:flex-none text-center px-3 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 font-medium text-xs transition-colors cursor-pointer">
              - Remove Top Floor
            </button>
            <button onClick={addFloor} className="flex-1 sm:flex-none text-center px-3 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-xs transition-colors cursor-pointer">
              + Add Floor
            </button>
          </div>
        </div>

        {/* FLOORS GRID */}
        {hotel.floors.map((floor) => {
          const stats = floorStats.find(s => s.floorId === floor.floorId);
          return (
            <div key={floor.floorId} className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden print:border-none print:shadow-none mb-6">
              {/* Floor Header */}
              <div className="bg-gray-50 border-b border-gray-200 px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between print:bg-white print:border-b-2 print:border-gray-800 print:px-0 gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-gray-800">Floor Level {floor.floorNumber}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Stats: {stats?.vacant} Vacant Beds / {stats?.occupied} Occupied
                  </p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto print:hidden">
                  <button onClick={() => addUnit(floor.floorId, 'room')} className="flex-1 sm:flex-none text-center px-3 py-1.5 text-xs border border-gray-300 rounded-md hover:bg-white bg-gray-100 text-gray-700 font-medium transition-colors cursor-pointer">
                    + Add Room
                  </button>
                  <button onClick={() => addUnit(floor.floorId, 'hall')} className="flex-1 sm:flex-none text-center px-3 py-1.5 text-xs border border-gray-300 rounded-md hover:bg-white bg-gray-100 text-gray-700 font-medium transition-colors cursor-pointer">
                    + Add Hall
                  </button>
                </div>
              </div>

              {/* Units Area */}
              <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 print:px-0">
                {floor.rooms.length === 0 && (
                  <p className="text-sm text-gray-400 italic col-span-full print:hidden">No rooms or halls added on this floor yet.</p>
                )}
                {floor.rooms.map((unit) => (
                  <div key={unit.unitId} className={`p-4 rounded-xl border ${unit.type === 'hall' ? 'border-purple-200 bg-purple-50/20' : 'border-gray-200'} flex flex-col justify-between`}>
                    <div>
                      <div className="flex justify-between items-start mb-3 gap-2">
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${unit.type === 'hall' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                            {unit.type}
                          </span>
                          <h4 className="text-base font-bold text-gray-800 mt-1">{unit.type === 'room' ? `Room ${unit.unitNumber}` : unit.unitNumber}</h4>
                        </div>
                        <button 
                          onClick={() => addBed(floor.floorId, unit.unitId)}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold print:hidden cursor-pointer whitespace-nowrap"
                        >
                          + Add Bed
                        </button>
                      </div>

                      {/* Beds Strip */}
                      <div className="space-y-2 mt-2">
                        {unit.beds.map((bed, idx) => (
                          <div key={bed.bedId} className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-lg bg-gray-50 border border-gray-100 text-xs gap-2">
                            <div className="flex items-start space-x-2 overflow-hidden w-full sm:w-3/4">
                              <span className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${bed.isOccupied ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                              <div className="overflow-hidden min-w-0">
                                <span className="font-mono text-gray-400 mr-1">B{idx + 1}:</span>
                                {bed.isOccupied ? (
                                  <span className="font-medium text-gray-700 break-words">
                                    {bed.guestName} <span className="text-gray-500 font-normal block sm:inline sm:ml-1 text-[11px]">({bed.contactNumber})</span>
                                  </span>
                                ) : (
                                  <span className="text-gray-400 italic">Vacant Space</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center justify-end space-x-3 sm:space-x-2 border-t sm:border-t-0 border-gray-200/60 pt-2 sm:pt-0 print:hidden w-full sm:w-auto">
                              {!bed.isOccupied ? (
                                <button 
                                  onClick={() => setAllocationForm({
                                    isOpen: true, floorId: floor.floorId, unitId: unit.unitId, unitType: unit.type, bedId: bed.bedId, guestName: '', contactNumber: ''
                                  })}
                                  className="text-[11px] bg-white border border-gray-300 text-gray-600 hover:bg-gray-50 px-2 py-0.5 rounded shadow-2xs font-medium cursor-pointer"
                                >
                                  Assign
                                </button>
                              ) : (
                                <button 
                                  onClick={() => checkoutGuest(floor.floorId, unit.unitId, bed.bedId)}
                                  className="text-[11px] text-red-500 hover:text-red-700 font-medium cursor-pointer"
                                >
                                  Vacate
                                </button>
                              )}
                              <button onClick={() => deleteBed(floor.floorId, unit.unitId, bed.bedId)} className="text-gray-400 hover:text-red-500 transition-colors text-lg font-light px-1 cursor-pointer">
                                &times;
                              </button>
                            </div>
                          </div>
                        ))}
                        {unit.beds.length === 0 && <p className="text-xs text-gray-400 italic">No beds provisioned.</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </main>

      {/* --- DRILL DOWN REPORTING OVERLAY MODAL --- */}
      {filterModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50 print:hidden">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] sm:max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-gray-100">
            
            {/* Modal Head */}
            <div className="px-4 sm:px-6 py-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-gray-800 capitalize">
                  Drill Down Matrix: Total {filterModal.type} Units
                </h3>
                <p className="text-xs text-gray-500 mt-0.5 hidden sm:block">Click any floor row to view its room-by-room status data.</p>
              </div>
              <button 
                onClick={() => setFilterModal({ isOpen: false, type: null })}
                className="text-gray-400 hover:text-gray-600 font-bold text-2xl p-1 cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Dynamic Body Content */}
            <div className="p-3 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-6">
              
              {/* Floor Level Responsive Table Container */}
              <div className="border border-gray-200 rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[500px] sm:min-w-0">
                  <thead>
                    <tr className="bg-gray-100 border-b border-gray-200 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                      <th className="px-4 py-3">Floor Number</th>
                      <th className="px-4 py-3">Rooms / Halls</th>
                      <th className="px-4 py-3">Beds Count Matrix</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {floorStats.map(f => (
                      <tr 
                        key={f.floorId} 
                        onClick={() => setSelectedFloorId(selectedFloorId === f.floorId ? null : f.floorId)}
                        className={`hover:bg-gray-50 cursor-pointer transition-colors ${selectedFloorId === f.floorId ? 'bg-indigo-50/40' : ''}`}
                      >
                        <td className="px-4 py-3 font-bold text-gray-700">Floor {f.floorNumber}</td>
                        <td className="px-4 py-3 text-gray-500">{f.roomsCount} R / {f.hallsCount} H</td>
                        <td className="px-4 py-3 font-medium">
                          <span className="text-emerald-600">{f.occupied} Occ</span> / <span className="text-amber-600">{f.vacant} Vac</span>
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-bold text-indigo-600 whitespace-nowrap">
                          {selectedFloorId === f.floorId ? 'Hide Rooms ▲' : 'Drill Down Rooms ▼'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Room Level Sub-Drilldown Grid */}
              {selectedFloorId && (
                <div className="bg-gray-50 border border-gray-200 p-3 sm:p-4 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Room-wise Breakdown Matrix for Selected Floor
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {hotel.floors.find(f => f.floorId === selectedFloorId)?.rooms.map(unit => {
                      const matchedBeds = unit.beds.filter(b => filterModal.type === 'occupied' ? b.isOccupied : !b.isOccupied);
                      return (
                        <div key={unit.unitId} className="bg-white p-3 rounded-lg border border-gray-200 shadow-2xs">
                          <div className="flex justify-between items-center mb-2 gap-2">
                            <span className="font-bold text-xs sm:text-sm text-gray-800 truncate">{unit.type === 'room' ? `Room ${unit.unitNumber}` : unit.unitNumber}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex-shrink-0 ${filterModal.type === 'occupied' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                              {matchedBeds.length} Match
                            </span>
                          </div>
                          <div className="space-y-1 max-h-24 overflow-y-auto text-[11px] text-gray-500">
                            {unit.beds.map((b, i) => (
                              <div key={b.bedId} className="flex justify-between border-b border-gray-50 pb-0.5 gap-2">
                                <span>Bed #{i+1}</span>
                                <span className="font-medium truncate max-w-[120px]">
                                  {b.isOccupied ? b.guestName : 'Empty Space'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- CHECK-IN ASSIGNMENT MODAL FORM --- */}
      {allocationForm.isOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-3 sm:p-4 z-50 print:hidden">
          <form onSubmit={handleAllocationSubmit} className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4">
            <h3 className="text-base sm:text-lg font-bold text-gray-800">Assign Guest to Bed Allocation</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Guest Full Name</label>
                <input 
                  type="text" 
                  required
                  value={allocationForm.guestName}
                  onChange={e => setAllocationForm(prev => ({ ...prev, guestName: e.target.value }))}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Contact Phone Number</label>
                <input 
                  type="tel" 
                  required
                  value={allocationForm.contactNumber}
                  onChange={e => setAllocationForm(prev => ({ ...prev, contactNumber: e.target.value }))}
                  placeholder="e.g. +91 96440 XXXXX"
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button 
                type="button" 
                onClick={() => setAllocationForm({ isOpen: false, floorId: null, unitId: null, bedId: null, guestName: '', contactNumber: '' })}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 shadow-xs cursor-pointer"
              >
                Confirm Allocation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- HIDDEN CLEAN TABLE FOR PERFECT PDF PRINT PRINTING TARGETS --- */}
      <div className="hidden print:block w-full">
        <h2 className="text-xl font-bold mb-2">Master Room Allocation Matrix Report</h2>
        <p className="text-xs text-gray-500 mb-4">Total Capacity Status: {occupiedBeds} Beds Occupied | {vacantBeds} Beds Vacant</p>
        <table className="w-full border-collapse border border-gray-400 text-xs">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-400 p-2 text-left">Floor</th>
              <th className="border border-gray-400 p-2 text-left">Unit Number</th>
              <th className="border border-gray-400 p-2 text-left">Type</th>
              <th className="border border-gray-400 p-2 text-left">Bed Slot</th>
              <th className="border border-gray-400 p-2 text-left">Status</th>
              <th className="border border-gray-400 p-2 text-left">Guest Name</th>
              <th className="border border-gray-400 p-2 text-left">Contact Info</th>
            </tr>
          </thead>
          <tbody>
            {hotel.floors.map(floor => 
              floor.rooms.map(unit => 
                unit.beds.map((bed, bIdx) => (
                  <tr key={bed.bedId}>
                    <td className="border border-gray-400 p-2">Floor {floor.floorNumber}</td>
                    <td className="border border-gray-400 p-2 font-bold">{unit.unitNumber}</td>
                    <td className="border border-gray-400 p-2 uppercase">{unit.type}</td>
                    <td className="border border-gray-400 p-2">Slot #{bIdx + 1}</td>
                    <td className="border border-gray-400 p-2 font-medium">{bed.isOccupied ? 'Occupied' : 'Vacant'}</td>
                    <td className="border border-gray-400 p-2">{bed.isOccupied ? bed.guestName : '—'}</td>
                    <td className="border border-gray-400 p-2">{bed.isOccupied ? bed.contactNumber : '—'}</td>
                  </tr>
                ))
              )
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}