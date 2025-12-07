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

// A lista de lojas iniciais foi removida para forçar o uso do banco de dados (Supabase).
// export const INITIAL_STORES: Omit<Store, "id" | "operatingHours">[] = [ ... ];

// Função auxiliar para inicializar lojas com horários padrão
export function initializeStore(storeData: Omit<Store, "id" | "operatingHours">): Omit<Store, "id"> {
    return {
        ...storeData,
        operatingHours: DEFAULT_HOURS,
    };
}
