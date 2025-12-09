export interface OperatingHours {
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
}

export interface Store {
  id: string;
  name: string;
  cnpj: string;
  phone: string;
  email: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  employeeCount: number;
  operatingHours: OperatingHours; // NOVO CAMPO
}

const DEFAULT_HOURS: OperatingHours = {
    monday: "08:00 - 18:00",
    tuesday: "08:00 - 18:00",
    wednesday: "08:00 - 18:00",
    thursday: "08:00 - 18:00",
    friday: "08:00 - 18:00",
    saturday: "08:00 - 12:00",
    sunday: "Fechado",
};

// A static array is no longer needed here, it will be managed dynamically.
export const INITIAL_STORES: Omit<Store, "id" | "operatingHours">[] = [
    { name: "Farmácia Matriz", cnpj: "00.000.000/0001-01", phone: "(11) 99999-0001", email: "matriz@farmacia.com", address: { street: "Rua Principal, 123", city: "São Paulo", state: "SP", zip: "01000-000" }, employeeCount: 50 },
    { name: "Farmácia Filial Centro", cnpj: "00.000.000/0002-02", phone: "(11) 99999-0002", email: "centro@farmacia.com", address: { street: "Av. Central, 456", city: "São Paulo", state: "SP", zip: "01001-000" }, employeeCount: 25 },
    { name: "Farmácia Filial Bairro Norte", cnpj: "00.000.000/0003-03", phone: "(11) 99999-0003", email: "norte@farmacia.com", address: { street: "Rua das Flores, 789", city: "São Paulo", state: "SP", zip: "02000-000" }, employeeCount: 20 },
    { name: "Farmácia Filial Bairro Sul", cnpj: "00.000.000/0004-04", phone: "(11) 99999-0004", email: "sul@farmacia.com", address: { street: "Av. das Américas, 101", city: "São Paulo", state: "SP", zip: "04000-000" }, employeeCount: 22 },
    { name: "Farmácia Popular", cnpj: "00.000.000/0005-05", phone: "(11) 99999-0005", email: "popular@farmacia.com", address: { street: "Praça da Sé, 202", city: "São Paulo", state: "SP", zip: "01002-000" }, employeeCount: 15 },
    { name: "Farmácia Express", cnpj: "00.000.000/0006-06", phone: "(11) 99999-0006", email: "express@farmacia.com", address: { street: "Rua 24 Horas, 303", city: "São Paulo", state: "SP", zip: "01003-000" }, employeeCount: 18 },
];

// Função auxiliar para inicializar lojas com horários padrão
export function initializeStore(storeData: Omit<Store, "id" | "operatingHours">): Omit<Store, "id"> {
    return {
        ...storeData,
        operatingHours: DEFAULT_HOURS,
    };
}