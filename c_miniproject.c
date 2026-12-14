#include <ctype.h>
#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define TOTAL_ROOMS 30
#define RESTAURANT_NAME_LENGTH 50

struct Room
{
    int roomNumber;
    int status;       // 0 = Available, 1 = Occupied
    int category;     // 1 = Standard, 2 = Deluxe, 3 = Premium
    int customerID;
    int stayDays;
};

struct OrderItem
{
    char name[RESTAURANT_NAME_LENGTH];
    int price;
    int quantity;
};

struct Room rooms[TOTAL_ROOMS];

// Function declarations
void initializeRooms(void);
void displayRooms(void);
void checkIn(void);
void checkOut(void);
void displayAvailableRooms(void);
void displayCategory(int category);
void restaurantBilling(void);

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

static int readRestaurantInteger(const char *prompt, int *value)
{
    char input[100];
    char *end;
    long parsed;
    int character;

    printf("%s", prompt);
    if(fgets(input, sizeof(input), stdin) == NULL)
        return -1;

    if(strchr(input, '\n') == NULL && !feof(stdin))
    {
        while((character = getchar()) != '\n' && character != EOF)
            ;
        return 0;
    }

    errno = 0;
    parsed = strtol(input, &end, 10);
    if(errno == ERANGE || end == input)
        return 0;
    while(isspace((unsigned char)*end))
        end++;
    if(*end != '\0' || parsed < INT_MIN || parsed > INT_MAX)
        return 0;

    *value = (int)parsed;
    return 1;
}

static void displayRestaurantMenu(void)
{
    printf("\n========== RESTAURANT MENU ==========\n");
    printf("1. Veg Burger       - Rs. 120\n");
    printf("2. Cheese Pizza     - Rs. 250\n");
    printf("3. Pasta            - Rs. 180\n");
    printf("4. Paneer Tikka     - Rs. 220\n");
    printf("5. Veg Biryani      - Rs. 200\n");
    printf("6. Masala Dosa      - Rs. 100\n");
    printf("7. French Fries     - Rs.  90\n");
    printf("8. Veg Sandwich     - Rs. 110\n");
    printf("9. Coffee           - Rs.  60\n");
    printf("10. Ice Cream       - Rs.  80\n");
    printf("11. Add a custom item\n");
    printf("0. Generate bill and return to main menu\n");
}

// Take restaurant orders and generate an itemized bill
void restaurantBilling(void)
{
    const char *menuNames[] = {
        "Veg Burger", "Cheese Pizza", "Pasta", "Paneer Tikka",
        "Veg Biryani", "Masala Dosa", "French Fries", "Veg Sandwich",
        "Coffee", "Ice Cream"
    };
    const int menuPrices[] = {120, 250, 180, 220, 200, 100, 90, 110, 60, 80};
    struct OrderItem *order = NULL;
    size_t count = 0;
    size_t capacity = 0;
    size_t newCapacity;
    struct OrderItem *newOrder;
    char customName[RESTAURANT_NAME_LENGTH];
    char *newline;
    const char *itemName;
    long long total = 0;
    long long lineTotal;
    int choice, quantity, price;
    int inputStatus;
    int character;
    size_t i;

    while((character = getchar()) != '\n' && character != EOF)
        ;

    printf("\nStarting a restaurant order.\n");

    while(1)
    {
        displayRestaurantMenu();
        inputStatus = readRestaurantInteger("\nChoose an item: ", &choice);
        if(inputStatus < 0)
            break;
        if(inputStatus == 0 || choice < 0 || choice > 11)
        {
            printf("Please enter a menu number from 0 to 11.\n");
            continue;
        }
        if(choice == 0)
            break;

        if(choice == 11)
        {
            printf("Enter custom item name: ");
            if(fgets(customName, sizeof(customName), stdin) == NULL)
                break;

            newline = strchr(customName, '\n');
            if(newline != NULL)
            {
                *newline = '\0';
            }
            else if(!feof(stdin))
            {
                while((character = getchar()) != '\n' && character != EOF)
                    ;
                printf("Item name is too long (maximum %d characters).\n",
                       RESTAURANT_NAME_LENGTH - 1);
                continue;
            }

            if(customName[0] == '\0')
            {
                printf("Item name cannot be empty.\n");
                continue;
            }
            itemName = customName;

            inputStatus = readRestaurantInteger(
                "Enter custom item price in rupees: ", &price);
            if(inputStatus < 0)
                break;
            if(inputStatus == 0 || price <= 0)
            {
                printf("Please enter a valid positive price.\n");
                continue;
            }
        }
        else
        {
            itemName = menuNames[choice - 1];
            price = menuPrices[choice - 1];
        }

        inputStatus = readRestaurantInteger("Enter quantity: ", &quantity);
        if(inputStatus < 0)
            break;
        if(inputStatus == 0 || quantity <= 0)
        {
            printf("Please enter a positive whole-number quantity.\n");
            continue;
        }

        lineTotal = (long long)price * quantity;
        if(total > LLONG_MAX - lineTotal)
        {
            printf("This order exceeds the maximum bill amount.\n");
            continue;
        }

        if(count == capacity)
        {
            newCapacity = capacity == 0 ? 8 : capacity * 2;
            if(newCapacity < capacity ||
               newCapacity > (size_t)-1 / sizeof(*order))
            {
                fprintf(stderr, "Unable to store more order items.\n");
                free(order);
                return;
            }
            newOrder = realloc(order, newCapacity * sizeof(*order));
            if(newOrder == NULL)
            {
                fprintf(stderr, "Unable to allocate memory for the order.\n");
                free(order);
                return;
            }
            order = newOrder;
            capacity = newCapacity;
        }

        strcpy(order[count].name, itemName);
        order[count].price = price;
        order[count].quantity = quantity;
        count++;
        total += lineTotal;
        printf("Added %d x %s. Current total: Rs. %lld\n",
               quantity, itemName, total);
    }

    if(count == 0)
    {
        printf("\nNo items were ordered. No bill to generate.\n");
    }
    else
    {
        printf("\n================ RESTAURANT BILL ================\n");
        printf("%-24s %8s %8s %12s\n",
               "Item", "Price", "Qty", "Amount");
        printf("--------------------------------------------------\n");
        for(i = 0; i < count; i++)
        {
            printf("%-24s %8d %8d %12lld\n",
                   order[i].name, order[i].price, order[i].quantity,
                   (long long)order[i].price * order[i].quantity);
        }
        printf("--------------------------------------------------\n");
        printf("%-42s Rs. %lld\n", "TOTAL", total);
        printf("==================================================\n");
    }

    free(order);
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
        printf("\n5. Restaurant Billing");
        printf("\n6. Exit");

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
                restaurantBilling();
                break;

            case 6:
                printf("\nThank you for using STAYORA!\n");
                break;

            default:
                printf("\nInvalid Choice!\n");
        }

    } while(choice != 6);

    return 0;
}
