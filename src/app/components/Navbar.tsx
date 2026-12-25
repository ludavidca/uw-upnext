import React, { useState, KeyboardEvent } from "react";
import { FaArrowRight } from "react-icons/fa"; // Import an arrow icon from react-icons
import { events } from "./types/eventType";
import { Dispatch, SetStateAction } from "react";
import { textMatch } from "@/lib/search";


interface NavbarProps {
  onLogoClick: Dispatch<SetStateAction<events[]>>;
  onSearch: (results: events[]) => void;
  setCategory: (main: string) => void;
  allEvents: events[];
}

export default function Navbar({onLogoClick, onSearch, setCategory, allEvents}:NavbarProps) {
  const [query, setQuery] = useState("");

  const handleIndexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  const handleLogoClick= () => {
    onLogoClick([]);
    setCategory("main");
    setQuery("");
  }


  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      runSearch();
    }
  };

  // Exact text search over events.json. The old vector search (api/vectorEvents) is kept but unused.
  const runSearch = () => {
    const d = (e: events) => e.event_details;
    onSearch(textMatch(allEvents, query, (e) => ({ name: d(e).event_name ?? "", rest: [d(e).event_description, d(e).location, e.account, e.caption].join(" ") })));
    setQuery("");
  };

  return (
    <div className="flex items-center justify-between p-3 bg-transparent">
      {/* Logo */}
      <div className="items-center hidden sm:flex cursor-pointer">
        <img
          src="./logo.svg"
          alt="Logo"
          onClick={handleLogoClick}
          className="mx-5 mb-2 w-auto h-16 "
        />
      </div>

      {/* Search Bar */}

      <div className="relative flex w-full sm:w-auto">
        <input
          type="text"
          placeholder="Search Topics"
          className="grow p-3 pl-10 pr-10 rounded-full bg-transparent transition-transform transform gradient-searchbar w-72 sm:hover:w-96 sm:hover:scale-110 text-center text-white"
          onChange={handleIndexChange}
          onKeyPress={handleKeyPress}
          value={query}
        />
        {/* Arrow Icon */}
        <FaArrowRight
          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-300 cursor-pointer sm:hidden"
          onClick={runSearch}
        />
      </div>
      {/* CTA Buttons */}
      <div className="w-[10%] hidden sm:flex"></div>
      {/* <div className=" hidden sm:flex  items-center space-x-4">
        <button
          className="px-4 py-2 bg-gray-300 rounded-3xl"
          style={{ color: "rgb(133,0,205)" }}
        >
          Sign In
        </button>
      </div> */}
    </div>
  );
}
