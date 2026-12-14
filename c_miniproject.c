
#include <stdio.h>

#define TOTAL_ROOMS 30

struct Room
{
    int roomNumber;
    int status;       // 0 = Available, 1 = Occupied
    int category;     // 1 = Standard, 2 = Deluxe, 3 = Premium
    int customerID;
    int stayDays;
};

struct Room rooms[TOTAL_ROOMS];

// Function declarations
void initializeRooms(void);
void displayRooms(void);
void checkIn(void);
void checkOut(void);
void displayAvailableRooms(void);
void displayCategory(int category);

// Initialize all 30 rooms
void initializeRooms(void)
{
    int i;

    for(i = 0; i < TOTAL_ROOMS; i++)
    {
        rooms[i].roomNumber = 101 + i;
        rooms[i].status = 0;
        rooms[i].category = (i / 10) + 1;
        rooms[i].customerID = 0;
        rooms[i].stayDays = 0;
    }
}

// Display room category
void displayCategory(int category)
{
   
    switch(category)
    {
        case 1:
            printf("Standard");
            break;

        case 2:
            printf("Deluxe");
            break;

        case 3:
            printf("Premium");
            break;

        default:
            printf("Unknown");
    }
}

// Display all rooms
void displayRooms(void)
{
    int i;

    printf("\n========== ROOM DETAILS ==========\n");

    printf("\nRoom No.  Category    Status");

    for(i = 0; i < TOTAL_ROOMS; i++)
    {
        printf("\n%d       ", rooms[i].roomNumber);

        displayCategory(rooms[i].category);

        if(rooms[i].status == 0)
            printf("       Available");
        else
            printf("       Occupied");
    }

    printf("\n");
}

// Display only available rooms
void displayAvailableRooms(void)
{
    int i;
    int availableByCategory[4] = {0};

    printf("\n======= AVAILABLE ROOMS BY CATEGORY =======\n");

    for(i = 0; i < TOTAL_ROOMS; i++)
    {
        if(rooms[i].status == 0 &&
           rooms[i].category >= 1 &&
           rooms[i].category <= 3)
        {
            availableByCategory[rooms[i].category]++;
        }
    }

    for(i = 1; i <= 3; i++)
    {
        printf("\n");
        displayCategory(i);
        printf(": %d", availableByCategory[i]);
    }

    printf("\n");
}

// Customer check-in
void checkIn(void)
{
    int category, customer, days;
    int i, found = 0;

    printf("\nEnter Customer ID: ");
    scanf("%d", &customer);

    // Check duplicate active customer ID
    for(i = 0; i < TOTAL_ROOMS; i++)
    {
        if(rooms[i].status == 1 &&
           rooms[i].customerID == customer)
        {
            printf("\nCustomer already has a room!\n");
            return;
        }
    }

     {
        printf("        Room Rates (per Night):       \n");
        printf("1. Standard: 1000/-\n");
        printf("2. Deluxe: 1500/-\n");
        printf("3. Premium: 2000/-\n");
        printf("Enter your choice: ");
        scanf("%d", &category);
     }
    if(category < 1 || category > 3)
    {
        printf("\nInvalid category!\n");
        return;
    }

    printf("\nEnter Number of Stay Days: ");
    scanf("%d", &days);

    if(days <= 0)
    {
        printf("\nInvalid number of days!\n");
        return;
    }

    // Find an available room
    for(i = 0; i < TOTAL_ROOMS; i++)
    {
        if(rooms[i].category == category &&
           rooms[i].status == 0)
        {
            rooms[i].status = 1;
            rooms[i].customerID = customer;
            rooms[i].stayDays = days;

            printf("\nCheck-in Successful!");
            printf("\nAllocated Room: %d",
                   rooms[i].roomNumber);

            printf("\nCustomer ID: %d", customer);
            printf("\nStay Days: %d\n", days);

            found = 1;
            break;
        }
    }

    if(found == 0)
    {
        printf("\nNo rooms available in this category!\n");
    }
}

// Customer check-out
void checkOut(void)
{
    int rate, totalAmount, discount, netAmount;
    int roomNumber, i, found = 0;

    printf("\nEnter Room Number: ");
    scanf("%d", &roomNumber);

    for(i = 0; i < TOTAL_ROOMS; i++)
    {
        if(rooms[i].roomNumber == roomNumber)
        {
            found = 1;

            if(rooms[i].status == 1)
            {
                switch(rooms[i].category)
                {
                    case 1:
                        rate = 1000;
                        break;
                    case 2:
                        rate = 1500;
                        break;
                    case 3:
                        rate = 2000;
                        break;
                    default:
                        printf("\nInvalid room category!\n");
                        return;
                }

                totalAmount = rate * rooms[i].stayDays;
                discount = rooms[i].stayDays > 5
                               ? totalAmount / 10
                               : 0;
                netAmount = totalAmount - discount;

                printf("\nRoom Number: %d",
                       rooms[i].roomNumber);

                printf("\nCustomer ID: %d",
                       rooms[i].customerID);

                printf("\nStay Days: %d", rooms[i].stayDays);
                printf("\nRoom Rate per Night: %d/-", rate);
                printf("\nTotal Bill: %d/-", totalAmount);
                printf("\nDiscount: %d/-", discount);
                printf("\nNet Bill: %d/-", netAmount);
                printf("\nCheckout Successful!");

                // Make room available
                rooms[i].status = 0;
                rooms[i].customerID = 0;
                rooms[i].stayDays = 0;

                printf("\nRoom is now Available.\n");
            }
            else
            {
                printf("\nThis room is already available!\n");
            }

            break;
        }
    }

    if(found == 0)
    {
        printf("\nInvalid Room Number!\n");
    }
}

// Main function
int main(void)
{
    int choice;

    initializeRooms();

    do
    {
        printf("\n\n========== STAYORA ==========");
        printf("\n1. Display All Rooms");
        printf("\n2. Display Available Rooms");
        printf("\n3. Customer Check-in");
        printf("\n4. Customer Check-out");
        printf("\n5. Exit");

        printf("\nEnter Your Choice: ");
        scanf("%d", &choice);

        switch(choice)
        {
            case 1:
                displayRooms();
                break;

            case 2:
                displayAvailableRooms();
                break;

            case 3:
                checkIn();
                break;

            case 4:
                checkOut();
                break;

            case 5:
                printf("\nThank you for using STAYORA!\n");
                break;

            default:
                printf("\nInvalid Choice!\n");
        }

    } while(choice != 5);

    return 0;
}
